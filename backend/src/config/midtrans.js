import midtransClient from 'midtrans-client';

const configured = Boolean(process.env.MIDTRANS_SERVER_KEY && process.env.MIDTRANS_CLIENT_KEY);
const options = {
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
  serverKey: process.env.MIDTRANS_SERVER_KEY,
  clientKey: process.env.MIDTRANS_CLIENT_KEY,
};
export const midtransSnap = configured ? new midtransClient.Snap(options) : null;
export const midtransCore = configured ? new midtransClient.CoreApi(options) : null;

export const midtransClientKey = configured ? process.env.MIDTRANS_CLIENT_KEY : '';
