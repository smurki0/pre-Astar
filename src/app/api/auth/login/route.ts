import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { comparePassword, generateToken, setAuthCookie } from '@/lib/auth';

// POST /api/auth/login - Login user
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    
    // Validate input
    if (!email || !password || email.length > 254 || password.length > 128) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }
    
    // Find user (case-insensitive email)
    const user = await db.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    });
    
    if (!user) {
      // Burn a bcrypt comparison so response timing does not reveal
      // whether the account exists.
      await comparePassword(password, '$2b$12$t3qFZY54j22DltA7/PbLuuAT/sLfsXCsMyTR4Z3MBoHs6Ers1IWWW' /* dummy hash, not a credential */);
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }
    
    // Check if blocked
    if (user.isBlocked) {
      return NextResponse.json(
        { error: 'Account has been blocked' },
        { status: 403 }
      );
    }
    
    // Compare password
    const isValidPassword = await comparePassword(password, user.password);
    
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }
    
    // Generate token
    const token = generateToken(user.id);
    
    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
      },
      token,
    });
    
    setAuthCookie(response, token);
    
    return response;
  } catch (error) {
    console.error('Error logging in:', error);
    return NextResponse.json(
      { error: 'Failed to login' },
      { status: 500 }
    );
  }
}
