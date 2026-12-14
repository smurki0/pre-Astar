import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// SECURITY: never hard-code the admin password in the repo. Provide it via
// the environment, e.g. ADMIN_PASSWORD='...' npx prisma db seed
const adminPassword = process.env.ADMIN_PASSWORD ?? ''
if (adminPassword.length < 12) {
  throw new Error('Set ADMIN_PASSWORD (min 12 chars) in the environment before running this script')
}


async function updatePassword() {
  const hashedPassword = await bcrypt.hash(adminPassword, 10)
  const user = await prisma.user.update({
    where: { email: 'admin@assttar.com' },
    data: { password: hashedPassword }
  })
  console.log('Password updated for:', user.email)
  await prisma.$disconnect()
}

updatePassword()
