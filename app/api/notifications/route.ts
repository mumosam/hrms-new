import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomUUID } from "crypto";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");
    const unreadOnly = searchParams.get("unreadOnly") === "true";

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    const notifications = await prisma.notification.findMany({
      where: { userId, ...(unreadOnly ? { isRead: false } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({
      notifications,
      count: notifications.length
    });

  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json(
      { error: "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    let { userId, title, message, type, link, referenceId, referenceType } = body;

    console.log("📝 Creating notification:", { userId, title, message, type });

    if (!userId || !title || !message) {
      return NextResponse.json(
        { error: "userId, title, and message are required" },
        { status: 400 }
      );
    }

    // First, try to resolve username to ID if needed
    let actualUserId = userId;
    
    // Check if userId is a username (not a UUID)
    if (!userId.includes('-') || userId.length < 36) {
      console.log(`🔍 Resolving username: ${userId}`);
      const userResult = await prisma.$queryRawUnsafe(`
        SELECT id FROM User WHERE username = '${userId}'
      `);
      
      if (userResult && Array.isArray(userResult) && userResult.length > 0) {
        actualUserId = userResult[0].id;
        console.log(`✅ Resolved username '${userId}' to ID: ${actualUserId}`);
      } else {
        console.log(`❌ Username '${userId}' not found`);
        return NextResponse.json(
          { error: `User '${userId}' not found` },
          { status: 404 }
        );
      }
    }

    // Verify the user exists in the User table
    const verifyUser = await prisma.$queryRawUnsafe(`
      SELECT id, username FROM User WHERE id = '${actualUserId}'
    `);

    if (!verifyUser || !Array.isArray(verifyUser) || verifyUser.length === 0) {
      console.log(`❌ User ID ${actualUserId} does NOT exist in User table!`);
      return NextResponse.json(
        { error: `User ID ${actualUserId} not found` },
        { status: 404 }
      );
    }

    console.log(`✅ Verified user: ${verifyUser[0].username} (${verifyUser[0].id})`);

    // Generate UUID for notification
    const notificationId = randomUUID();

    // Escape single quotes
    const escapedTitle = title.replace(/'/g, "''");
    const escapedMessage = message.replace(/'/g, "''");

    // Insert notification
    await prisma.$executeRawUnsafe(`
      INSERT INTO Notification (
        id, userId, title, message, type, link, referenceId, referenceType, isRead, createdAt, updatedAt
      ) VALUES (
        '${notificationId}', '${actualUserId}', '${escapedTitle}', '${escapedMessage}', '${type || 'info'}', 
        '${link || ''}', '${referenceId || ''}', '${referenceType || ''}', 
        0, datetime('now'), datetime('now')
      )
    `);

    console.log(`✅ Notification created with ID: ${notificationId}`);

    // Get the created notification
    const notifications = await prisma.$queryRawUnsafe(`
      SELECT * FROM Notification WHERE id = '${notificationId}'
    `);

    return NextResponse.json({
      success: true,
      notification: Array.isArray(notifications) && notifications.length > 0 ? notifications[0] : null
    });

  } catch (error) {
    console.error("Error creating notification:", error);
    return NextResponse.json(
      { error: "Failed to create notification" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { notificationId, userId, markAll } = body;

    if (markAll && userId) {
      await prisma.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true, readAt: new Date() } });
      return NextResponse.json({
        success: true,
        message: "All notifications marked as read"
      });
    }

    if (!notificationId || !userId) {
      return NextResponse.json(
        { error: "Notification ID is required" },
        { status: 400 }
      );
    }

    await prisma.notification.updateMany({ where: { id: notificationId, userId }, data: { isRead: true, readAt: new Date() } });

    return NextResponse.json({
      success: true,
      message: "Notification marked as read"
    });

  } catch (error) {
    console.error("Error updating notification:", error);
    return NextResponse.json(
      { error: "Failed to update notification" },
      { status: 500 }
    );
  }
}
