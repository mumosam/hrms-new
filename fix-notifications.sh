#!/bin/bash

echo "========================================="
echo "Creating Notification System Files"
echo "========================================="

# Create directories
mkdir -p app/api/notifications
mkdir -p app/api/reviews/hos
mkdir -p lib

# ============================================
# 1. NOTIFICATION API - Using correct Prisma schema fields
# ============================================
cat > app/api/notifications/route.ts << 'NOTIFICATIONAPI'
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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

    const where: any = { userId };
    if (unreadOnly) {
      where.isRead = false;
    }

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50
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
    const { userId, title, message, type, link, referenceId, referenceType } = body;

    if (!userId || !title || !message) {
      return NextResponse.json(
        { error: "userId, title, and message are required" },
        { status: 400 }
      );
    }

    const notification = await prisma.notification.create({
      data: {
        userId: userId,
        title: title,
        message: message,
        type: type || "info",
        link: link || null,
        referenceId: referenceId || null,
        referenceType: referenceType || null,
        isRead: false
      }
    });

    return NextResponse.json({
      success: true,
      notification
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
      await prisma.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true, readAt: new Date() }
      });
      return NextResponse.json({
        success: true,
        message: "All notifications marked as read"
      });
    }

    if (!notificationId) {
      return NextResponse.json(
        { error: "Notification ID is required" },
        { status: 400 }
      );
    }

    const notification = await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true, readAt: new Date() }
    });

    return NextResponse.json({
      success: true,
      notification
    });

  } catch (error) {
    console.error("Error updating notification:", error);
    return NextResponse.json(
      { error: "Failed to update notification" },
      { status: 500 }
    );
  }
}
NOTIFICATIONAPI

echo "✅ Notification API created!"

# ============================================
# 2. NOTIFICATION HELPER
# ============================================
cat > lib/notificationHelper.ts << 'NOTIFICATIONHELPER'
import { prisma } from "./prisma";

export async function sendNotification(data: {
  userId: string;
  title: string;
  message: string;
  type?: string;
  link?: string;
  referenceId?: string;
  referenceType?: string;
}) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: data.userId,
        title: data.title,
        message: data.message,
        type: data.type || "info",
        link: data.link || null,
        referenceId: data.referenceId || null,
        referenceType: data.referenceType || null,
        isRead: false
      }
    });
    console.log(`📬 Notification sent to ${data.userId}: ${data.title}`);
    return notification;
  } catch (error) {
    console.error("Error sending notification:", error);
    return null;
  }
}

export async function getHODForEmployee(employeeId: string) {
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { dept: true }
    });

    if (!employee?.dept) {
      console.log(`No department found for employee: ${employeeId}`);
      return null;
    }

    const hod = await prisma.user.findFirst({
      where: {
        role: "hod",
        dept: employee.dept
      },
      select: {
        id: true,
        name: true,
        email: true,
        dept: true
      }
    });

    if (!hod) {
      console.log(`No HOD found for department: ${employee.dept}`);
      return null;
    }

    return hod;
  } catch (error) {
    console.error("Error finding HOD:", error);
    return null;
  }
}

export async function notifyHODAboutTraining(
  trainingRequestId: string,
  action: "approved" | "review_requested" | "reviewed"
) {
  try {
    const trainingRequest = await prisma.trainingRequest.findUnique({
      where: { id: trainingRequestId },
      include: {
        employee: {
          select: {
            id: true,
            fullName: true,
            email: true,
            dept: true
          }
        }
      }
    });

    if (!trainingRequest || !trainingRequest.employee) {
      console.error("Training request or employee not found");
      return null;
    }

    const employee = trainingRequest.employee;

    const hod = await prisma.user.findFirst({
      where: {
        role: "hod",
        dept: employee.dept
      },
      select: {
        id: true,
        name: true,
        email: true
      }
    });

    if (!hod) {
      console.error(`No HOD found for department: ${employee.dept}`);
      return null;
    }

    let title = "";
    let message = "";
    let type = "info";

    switch (action) {
      case "approved":
        title = "✅ Training Request Approved by HOS";
        message = `${employee.fullName} (${employee.dept}) training request for "${trainingRequest.courseRequested}" has been approved by HOS and now requires your review.`;
        type = "success";
        break;
      case "review_requested":
        title = "📝 Training Request Requires Review";
        message = `${employee.fullName} (${employee.dept}) training request for "${trainingRequest.courseRequested}" needs review. HOS has requested changes.`;
        type = "warning";
        break;
      case "reviewed":
        title = "📋 Training Request Reviewed by HOS";
        message = `${employee.fullName} (${employee.dept}) training request for "${trainingRequest.courseRequested}" has been reviewed by HOS. Please check the comments.`;
        type = "info";
        break;
    }

    const link = `/hod/training/${trainingRequestId}`;

    return await sendNotification({
      userId: hod.id,
      title,
      message,
      type,
      link,
      referenceId: trainingRequestId,
      referenceType: "training_request"
    });

  } catch (error) {
    console.error("Error notifying HOD:", error);
    return null;
  }
}
NOTIFICATIONHELPER

echo "✅ Notification Helper created!"

# ============================================
# 3. HOS REVIEWS API
# ============================================
cat > app/api/reviews/hos/route.ts << 'HOSREVIEWS'
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notifyHODAboutTraining } from "@/lib/notificationHelper";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const employeeId = searchParams.get("employeeId");

    if (!employeeId) {
      return NextResponse.json(
        { error: "Employee ID is required" },
        { status: 400 }
      );
    }

    const reviews = await prisma.trainingRequest.findMany({
      where: {
        employeeId: employeeId,
        OR: [
          { status: "HOS Review Requested", currentStage: "HR" },
          { status: "HR Approved", currentStage: "HOS" },
          { status: "Submitted", currentStage: "HOS" }
        ]
      },
      select: {
        id: true,
        courseRequested: true,
        justification: true,
        employeeId: true,
        employeeEmail: true,
        status: true,
        currentStage: true,
        dateSubmitted: true,
        preferredStartDate: true,
        preferredEndDate: true,
        estimatedCost: true,
        trainingProvider: true,
        trainingMode: true,
        reviewComment: true,
        reviewedBy: true,
        reviewedOn: true,
        createdAt: true,
        updatedAt: true,
        hrApprovedBy: true,
        hrApprovedOn: true,
        hosApprovedBy: true,
        hosApprovedOn: true
      },
      orderBy: { createdAt: "desc" }
    });

    const formattedReviews = reviews.map(review => {
      let status = "Pending";
      let priority = "Medium";
      
      if (review.status === "HOS Review Requested") status = "Pending";
      else if (review.status === "HR Approved" && review.currentStage === "HOS") status = "In Progress";
      else if (review.status === "Submitted" && review.currentStage === "HOS") status = "Pending";
      
      if (review.estimatedCost && review.estimatedCost > 50000) priority = "High";
      else if (review.estimatedCost && review.estimatedCost > 20000) priority = "Medium";
      else priority = "Low";

      return {
        id: review.id,
        title: review.courseRequested,
        description: review.justification || "Training request requiring HOS review",
        requestedBy: review.reviewedBy || "Employee",
        requestedDate: review.dateSubmitted ? review.dateSubmitted.toISOString() : new Date().toISOString(),
        dueDate: review.preferredStartDate ? review.preferredStartDate.toISOString() : null,
        status,
        priority,
        type: "Training Approval",
        cost: review.estimatedCost,
        provider: review.trainingProvider,
        mode: review.trainingMode,
        reviewComment: review.reviewComment,
        reviewedBy: review.reviewedBy,
        reviewedOn: review.reviewedOn,
        currentStage: review.currentStage,
        hrApprovedBy: review.hrApprovedBy,
        hrApprovedOn: review.hrApprovedOn
      };
    });

    return NextResponse.json({
      reviews: formattedReviews,
      count: formattedReviews.length
    });
  } catch (error) {
    console.error("Error fetching HOS review requests:", error);
    return NextResponse.json(
      { error: "Failed to fetch review requests" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { reviewId, status, comment, action } = body;

    if (!reviewId) {
      return NextResponse.json(
        { error: "Review ID is required" },
        { status: 400 }
      );
    }

    let newStatus = status;
    let newStage = "HOS";
    let notificationAction: "approved" | "review_requested" | "reviewed" = "reviewed";
    
    if (action === "approve") {
      newStatus = "HOS Approved";
      newStage = "Finance";
      notificationAction = "approved";
    } else if (action === "reject") {
      newStatus = "Rejected";
      newStage = "HR";
      notificationAction = "reviewed";
    } else if (action === "request_changes") {
      newStatus = "HOS Review Requested";
      newStage = "HR";
      notificationAction = "review_requested";
    } else if (action === "review") {
      newStatus = "HOS Review Requested";
      newStage = "HR";
      notificationAction = "reviewed";
    }

    const updatedRequest = await prisma.trainingRequest.update({
      where: { id: reviewId },
      data: {
        status: newStatus,
        currentStage: newStage,
        hosApprovedBy: action === "approve" ? "HOS" : null,
        hosApprovedOn: action === "approve" ? new Date() : null,
        reviewComment: comment || null,
        reviewedBy: "HOS",
        reviewedOn: new Date(),
        ...(action === "reject" && {
          rejectReason: comment || "Rejected by HOS",
          rejectedBy: "HOS",
          rejectedStage: "HOS"
        })
      }
    });

    if (action === "approve" || action === "request_changes" || action === "review") {
      await notifyHODAboutTraining(reviewId, notificationAction);
    }

    return NextResponse.json({
      success: true,
      review: updatedRequest,
      message: `Review ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "updated"} successfully`,
      notificationSent: action !== "reject"
    });
  } catch (error) {
    console.error("Error updating HOS review:", error);
    return NextResponse.json(
      { error: "Failed to update review" },
      { status: 500 }
    );
  }
}
HOSREVIEWS

echo "✅ HOS Reviews API created!"

echo ""
echo "========================================="
echo "✅ All files created successfully!"
echo "========================================="
echo ""
echo "The files use the correct Prisma schema field names:"
echo "  - 'type' (not 'alertType')"
echo "  - 'isRead' (not 'read')"
echo "  - 'createdAt' (not 'timestamp')"
echo "  - 'referenceId' (not 'relatedEntityId')"
echo "  - 'referenceType' (not 'relatedEntityType')"
echo ""
echo "Now restart your server and test!"

