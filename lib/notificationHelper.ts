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
    // Check if user exists using raw SQL
    const userResult = await prisma.$queryRawUnsafe(
      `SELECT id, username FROM User WHERE id = '${data.userId}'`
    );

    if (!userResult || !Array.isArray(userResult) || userResult.length === 0) {
      console.error(`❌ User not found: ${data.userId}`);
      return null;
    }

    console.log(`✅ User found: ${userResult[0].username}`);

    // Insert notification using raw SQL
    await prisma.$executeRawUnsafe(`
      INSERT INTO Notification (
        id, userId, title, message, type, link, referenceId, referenceType, isRead, createdAt, updatedAt
      ) VALUES (
        uuid(), '${data.userId}', '${data.title.replace(/'/g, "''")}', '${data.message.replace(/'/g, "''")}', '${data.type || 'info'}', 
        '${data.link || ''}', '${data.referenceId || ''}', '${data.referenceType || ''}', 
        0, datetime('now'), datetime('now')
      )
    `);

    console.log(`📬 Notification sent to ${data.userId}: ${data.title}`);
    
    // Get the created notification
    const notifications = await prisma.$queryRawUnsafe(`
      SELECT * FROM Notification 
      WHERE userId = '${data.userId}' 
      ORDER BY createdAt DESC 
      LIMIT 1
    `);

    return Array.isArray(notifications) && notifications.length > 0 ? notifications[0] : null;

  } catch (error) {
    console.error("Error sending notification:", error);
    return null;
  }
}

export async function getHODForEmployee(employeeId: string) {
  try {
    const employee = await prisma.$queryRawUnsafe(
      `SELECT dept FROM Employee WHERE id = '${employeeId}'`
    );

    if (!employee || !Array.isArray(employee) || employee.length === 0) {
      console.log(`No department found for employee: ${employeeId}`);
      return null;
    }

    const dept = employee[0].dept;
    
    const hod = await prisma.$queryRawUnsafe(`
      SELECT id, name, email, dept FROM User 
      WHERE role = 'hod' AND dept = '${dept}'
      LIMIT 1
    `);

    if (!hod || !Array.isArray(hod) || hod.length === 0) {
      console.log(`No HOD found for department: ${dept}`);
      return null;
    }

    return hod[0];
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
    const trainingRequest = await prisma.$queryRawUnsafe(
      `SELECT * FROM TrainingRequest WHERE id = '${trainingRequestId}'`
    );

    if (!trainingRequest || !Array.isArray(trainingRequest) || trainingRequest.length === 0) {
      console.error("Training request not found");
      return null;
    }

    const request = trainingRequest[0];
    
    const employee = await prisma.$queryRawUnsafe(`
      SELECT id, fullName, email, dept FROM Employee WHERE id = '${request.employeeId}'
    `);

    if (!employee || !Array.isArray(employee) || employee.length === 0) {
      console.error("Employee not found");
      return null;
    }

    const emp = employee[0];
    
    const hod = await prisma.$queryRawUnsafe(`
      SELECT id, name, email FROM User 
      WHERE role = 'hod' AND dept = '${emp.dept}'
      LIMIT 1
    `);

    if (!hod || !Array.isArray(hod) || hod.length === 0) {
      console.error(`No HOD found for department: ${emp.dept}`);
      return null;
    }

    const hodUser = hod[0];
    let title = "";
    let message = "";
    let type = "info";

    switch (action) {
      case "approved":
        title = "✅ Training Request Approved by HOS";
        message = `${emp.fullName} (${emp.dept}) training request for "${request.courseRequested}" has been approved by HOS and now requires your review.`;
        type = "success";
        break;
      case "review_requested":
        title = "📝 Training Request Requires Review";
        message = `${emp.fullName} (${emp.dept}) training request for "${request.courseRequested}" needs review. HOS has requested changes.`;
        type = "warning";
        break;
      case "reviewed":
        title = "📋 Training Request Reviewed by HOS";
        message = `${emp.fullName} (${emp.dept}) training request for "${request.courseRequested}" has been reviewed by HOS. Please check the comments.`;
        type = "info";
        break;
    }

    const link = `/hod/training/${trainingRequestId}`;

    return await sendNotification({
      userId: hodUser.id,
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