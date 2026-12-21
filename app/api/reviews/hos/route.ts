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
