import { iconPng } from '@/lib/icon-gen'
export const runtime = 'nodejs'
export async function GET() { return iconPng(512) }
