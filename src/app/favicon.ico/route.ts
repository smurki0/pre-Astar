import { iconIco } from '@/lib/icon-gen'
export const runtime = 'nodejs'
export async function GET() { return iconIco() }
