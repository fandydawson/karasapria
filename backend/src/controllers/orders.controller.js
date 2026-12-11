import crypto from 'node:crypto';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { midtransSnap, midtransCore } from '../config/midtrans.js';

function resolvePaymentStatus(txStatus, fraud) {
  const status = String(txStatus || '').toLowerCase();
  const fraudStatus = String(fraud || '').toLowerCase();
  if (status === 'settlement' || (status === 'capture' && (!fraudStatus || fraudStatus === 'accept'))) return 'PAID';
  if (status === 'pending') return 'PENDING_PAYMENT';
  if (['deny', 'cancel', 'expire', 'failure'].includes(status)) return 'CANCELLED';
  return null;
}

async function applyPaymentStatus(order, txStatus, fraud) {
  const nextStatus = resolvePaymentStatus(txStatus, fraud);
  if (!nextStatus) return order;

  await prisma.$transaction(async (tx) => {
    const changed = await tx.order.updateMany({
      where: { id: order.id, status: 'PENDING_PAYMENT' },
      data: { status: nextStatus },
    });

    // Kembalikan stok hanya sekali ketika pembayaran gagal/kedaluwarsa.
    if (changed.count === 1 && nextStatus === 'CANCELLED') {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
  });

  return prisma.order.findUnique({ where: { id: order.id }, include: { items: true } });
}

const schema = z.object({
  items: z.array(z.object({ productId: z.string(), quantity: z.number().int().min(1).max(20), volume: z.string().default('100ml') })).min(1),
  shipping: z.object({ name: z.string().min(2), phone: z.string().min(8), address: z.string().min(5), city: z.string().min(2), postalCode: z.string().min(4) }),
  courier: z.enum(['REGULER', 'EXPRESS', 'INSTANT']),
  shippingCost: z.number().int().nonnegative(),
});

export async function createOrder(req, res) {
  if (!midtransSnap) return res.status(503).json({ message: 'Pembayaran Midtrans belum dikonfigurasi. Isi konfigurasi Sandbox di backend/.env.' });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
  const d = parsed.data;
  const ids = [...new Set(d.items.map(i => i.productId))];
  const products = await prisma.product.findMany({ where: { id: { in: ids }, active: true } });
  if (products.length !== ids.length) return res.status(400).json({ message: 'Satu atau lebih produk tidak valid. Muat ulang katalog.' });
  for (const item of d.items) {
    const p = products.find(x => x.id === item.productId);
    if (!p || p.stock < item.quantity) return res.status(400).json({ message: `Stok ${p?.name || 'produk'} tidak mencukupi.` });
  }
  const subtotal = d.items.reduce((sum, i) => sum + products.find(p => p.id === i.productId).price * i.quantity, 0);
  const total = subtotal + d.shippingCost;
  const orderNumber = `KP-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  let order;
  try {
    order = await prisma.$transaction(async tx => {
      for (const item of d.items) {
        const changed = await tx.product.updateMany({ where: { id: item.productId, active: true, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
        if (changed.count !== 1) throw new Error(`Stok ${products.find(p => p.id === item.productId)?.name || 'produk'} baru saja berubah. Silakan coba lagi.`);
      }
      return tx.order.create({ data: {
        orderNumber, userId: req.user.id,
        shippingName: d.shipping.name, shippingPhone: d.shipping.phone, shippingAddress: d.shipping.address,
        shippingCity: d.shipping.city, postalCode: d.shipping.postalCode, courier: d.courier,
        shippingCost: d.shippingCost, paymentMethod: 'MIDTRANS_SNAP', subtotal, total,
        items: { create: d.items.map(i => { const p = products.find(x => x.id === i.productId); return { productId: p.id, productName: p.name, volume: i.volume, price: p.price, quantity: i.quantity }; }) },
      }, include: { items: true } });
    });
  } catch (error) {
    if (error.message.startsWith('Stok ')) return res.status(409).json({ message: error.message });
    throw error;
  }

  try {
    const customerName = d.shipping.name.trim().split(/\s+/);
    const transaction = await midtransSnap.createTransaction({
      transaction_details: { order_id: order.orderNumber, gross_amount: total },
      item_details: [
        ...d.items.map(i => { const p = products.find(x => x.id === i.productId); return { id: p.id, price: p.price, quantity: i.quantity, name: p.name.slice(0, 50) }; }),
        ...(d.shippingCost ? [{ id: 'SHIPPING', price: d.shippingCost, quantity: 1, name: `Ongkir ${d.courier}` }] : []),
      ],
      customer_details: { first_name: customerName[0], last_name: customerName.slice(1).join(' ') || undefined, email: req.user.email, phone: d.shipping.phone, shipping_address: { first_name: customerName[0], last_name: customerName.slice(1).join(' ') || undefined, phone: d.shipping.phone, address: d.shipping.address, city: d.shipping.city, postal_code: d.shipping.postalCode, country_code: 'IDN' } },
    });
    res.status(201).json({ order, snapToken: transaction.token, redirectUrl: transaction.redirect_url });
  } catch (error) {
    await prisma.$transaction(async tx => {
      await tx.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } });
      for (const item of d.items) await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
    });
    console.error('Midtrans Snap create transaction failed:', error.message);
    res.status(502).json({ message: 'Gagal membuat sesi pembayaran. Silakan coba kembali.' });
  }
}

export async function listOrders(req, res) {
  const where = req.user.role === 'ADMIN' ? {} : { userId: req.user.id };
  const orders = await prisma.order.findMany({ where, include: { items: true, user: { select: { name: true, email: true } } }, orderBy: { createdAt: 'desc' } });
  res.json({ orders });
}

export async function updateOrderStatus(req, res) {
  const parsed = z.object({ status: z.enum(['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED', 'CANCELLED']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: 'Status pesanan tidak valid.' });
  try {
    const order = await prisma.order.update({ where: { id: req.params.id }, data: { status: parsed.data.status }, include: { items: true, user: { select: { name: true, email: true } } } });
    res.json({ order });
  } catch (error) { if (error.code === 'P2025') return res.status(404).json({ message: 'Pesanan tidak ditemukan.' }); throw error; }
}


export async function midtransNotification(req, res) {
  const body = req.body || {};

  // Midtrans signature_key menggunakan Server Key.
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    return res.status(503).json({
      message: 'Midtrans Server Key belum dikonfigurasi.',
    });
  }

  const payload =
    `${body.order_id}${body.status_code}${body.gross_amount}${serverKey}`;

  const expected = crypto
    .createHash('sha512')
    .update(payload)
    .digest('hex');

  const received = String(body.signature_key || '');

  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(received);

  if (
    expectedBuffer.length !== receivedBuffer.length ||
    !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
  ) {
    return res.status(401).json({
      message: 'Signature notifikasi tidak valid.',
    });
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber: String(body.order_id) },
    include: { items: true },
  });

  if (!order) {
    return res.status(404).json({
      message: 'Pesanan tidak ditemukan.',
    });
  }

  const gross = Number(body.gross_amount);

  if (!Number.isFinite(gross) || Math.round(gross) !== order.total) {
    return res.status(400).json({
      message: 'Nominal notifikasi tidak sesuai pesanan.',
    });
  }

  const txStatus = String(body.transaction_status || '').toLowerCase();
  const updated = await applyPaymentStatus(order, txStatus, body.fraud_status);

  console.log(
    `Midtrans notification: ${order.orderNumber} | ${txStatus} | ${updated?.status || order.status}`
  );

  return res.json({ received: true, status: updated?.status || order.status });
}

export async function getOrder(req, res) {
  const order = await prisma.order.findFirst({
    where: {
      id: req.params.id,
      ...(req.user.role === 'ADMIN' ? {} : { userId: req.user.id }),
    },
    include: { items: true },
  });

  if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
  return res.json({ order });
}

export async function syncOrderPayment(req, res) {
  if (!midtransCore) {
    return res.status(503).json({ message: 'Pembayaran Midtrans belum dikonfigurasi.' });
  }

  const order = await prisma.order.findFirst({
    where: {
      id: req.params.id,
      ...(req.user.role === 'ADMIN' ? {} : { userId: req.user.id }),
    },
    include: { items: true },
  });

  if (!order) return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
  if (order.status !== 'PENDING_PAYMENT') return res.json({ order });

  try {
    const status = await midtransCore.transaction.status(order.orderNumber);
    const gross = Number(status.gross_amount);

    if (!Number.isFinite(gross) || Math.round(gross) !== order.total) {
      return res.status(400).json({ message: 'Nominal transaksi Midtrans tidak sesuai pesanan.' });
    }

    const updated = await applyPaymentStatus(order, status.transaction_status, status.fraud_status);
    return res.json({ order: updated });
  } catch (error) {
    // Transaksi mungkin belum tercatat di Midtrans; biarkan status tetap pending.
    console.error('Midtrans status check failed:', error.message);
    return res.json({ order });
  }
}