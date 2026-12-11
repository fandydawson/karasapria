import {z} from 'zod';
import {prisma} from '../config/prisma.js';
const include={category:{select:{id:true,name:true,slug:true}}};
export async function listProducts(req,res){
  const {category,sort='newest',maxPrice,featured,search,limit='60'}=req.query;
  const price={};if(maxPrice&&Number.isFinite(Number(maxPrice)))price.lte=Number(maxPrice);
  const where={active:true,...(category?{category:{slug:String(category).toLowerCase()}}:{}),...(featured==='true'?{featured:true}:{}),...(Object.keys(price).length?{price}:{}),...(search?{OR:[{name:{contains:String(search)}},{description:{contains:String(search)}}]}:{})};
  const orderBy=sort==='price_asc'?{price:'asc'}:sort==='price_desc'?{price:'desc'}:sort==='name'?{name:'asc'}:{createdAt:'desc'};
  const take=Math.min(Math.max(Number.parseInt(limit,10)||60,1),100);
  const products=await prisma.product.findMany({where,include,orderBy,take});res.json({products});
}
export async function getProduct(req,res){const product=await prisma.product.findFirst({where:{slug:req.params.slug,active:true},include});if(!product)return res.status(404).json({message:'Produk tidak ditemukan.'});res.json({product});}
const productSchema=z.object({name:z.string().min(2),slug:z.string().min(2).regex(/^[a-z0-9-]+$/),description:z.string().min(5),price:z.number().int().positive(),stock:z.number().int().nonnegative(),categoryId:z.string().min(1),tone:z.string().optional(),badge:z.string().optional(),notes:z.string().optional(),featured:z.boolean().optional(),active:z.boolean().optional()});
export async function createProduct(req,res){const parsed=productSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({message:parsed.error.issues[0].message});try{const product=await prisma.product.create({data:parsed.data,include});res.status(201).json({product});}catch(error){if(error.code==='P2002')return res.status(409).json({message:'Slug produk sudah digunakan.'});throw error;}}
export async function updateProduct(req,res){const parsed=productSchema.partial().safeParse(req.body);if(!parsed.success)return res.status(400).json({message:parsed.error.issues[0].message});try{const product=await prisma.product.update({where:{id:req.params.id},data:parsed.data,include});res.json({product});}catch(error){if(error.code==='P2025')return res.status(404).json({message:'Produk tidak ditemukan.'});if(error.code==='P2002')return res.status(409).json({message:'Slug produk sudah digunakan.'});throw error;}}
export async function deleteProduct(req,res){await prisma.product.update({where:{id:req.params.id},data:{active:false}});res.json({message:'Produk dinonaktifkan.'});}
export async function listCategories(req,res){const categories=await prisma.category.findMany({orderBy:{name:'asc'}});res.json({categories});}

export async function listAdminProducts(req,res){const products=await prisma.product.findMany({include,orderBy:{updatedAt:'desc'}});res.json({products});}
