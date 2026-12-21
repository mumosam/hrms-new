import { NextResponse } from 'next/server';
import { gmailService } from '@/lib/gmailService';

export async function GET() {
  try {
    const result = await gmailService.sendTestEmail();
    
    return NextResponse.json({
      success: result.success,
      message: result.message,
      messageId: result.messageId,
    });
  } catch (error) {
    console.error('Test email error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}
