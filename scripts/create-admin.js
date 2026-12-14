// Simple script to ensure an admin user exists with a phone number.
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'


const prisma = new PrismaClient()

// SECURITY: never hard-code the admin password in the repo. Provide it via
// the environment, e.g. ADMIN_PASSWORD='...' npx prisma db seed
const adminPassword = process.env.ADMIN_PASSWORD ?? ''
if (adminPassword.length < 12) {
  throw new Error('Set ADMIN_PASSWORD (min 12 chars) in the environment before running this script')
}


async function main() {
  const adminEmail = 'admin@assttar.com'
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } })
  if (existing) {
    console.log('Admin already exists:', existing.email)
    return
  }

  const hashedPassword = await bcrypt.hash(adminPassword, 10)
  const user = await prisma.user.create({
    data: {
      email: adminEmail,
      password: hashedPassword,
      name: 'Admin User',
      phone: '0000000000',
      role: 'admin',
      emailVerified: true,
    }
  })
  console.log('Admin created:', user.email)
}

main()
  .catch((e) => {
    console.error('Error creating admin:', e)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
