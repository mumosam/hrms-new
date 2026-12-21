import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { sendApplicantWorkflowEmail } from '@/lib/workflowEmail'
import { getAvailableLeaveTypes, getMinStartDate, LeaveTypeKey } from '@/app/hr/leave/leaveData'

// 🔥 Add a request deduplication map
const pendingRequests = new Map<string, Promise<any>>()
const processedIds = new Set<string>()

// 🔥 Clean up old entries periodically
setInterval(() => {
  const now = Date.now()
  // Clear processed IDs older than 1 minute
  for (const id of processedIds) {
    // We'll use a different approach - just clear if too many
    if (processedIds.size > 1000) {
      processedIds.clear()
    }
  }
}, 60000)

// Helper function to get HOD for an employee
async function getHODForEmployee(employeeId: string) {
  try {
    // First get the employee's department
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      select: { dept: true }
    })
    
    if (!employee || !employee.dept) {
      console.log(`⚠️ Employee ${employeeId} has no department`)
      return null
    }
    
    // Find the HOD for this department
    // Look for a user with role 'hod' and the same department
    const hod = await prisma.user.findFirst({
      where: {
        role: 'hod',
        dept: employee.dept,
        isActive: true
      }
    })
    
    if (!hod) {
      console.log(`⚠️ No HOD found for department: ${employee.dept}`)
      return null
    }
    
    return hod
  } catch (error) {
    console.error('Error finding HOD:', error)
    return null
  }
}

// Helper function to send notification
async function sendNotification(data: {
  userId: string
  title: string
  message: string
  type: string
  link?: string
  referenceId?: string
  referenceType?: string
}) {
  try {
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: data.userId }
    })
    
    if (!user) {
      console.log(`⚠️ User ${data.userId} not found, notification skipped`)
      return
    }
    
    // Create notification in database
    await prisma.notification.create({
      data: {
        userId: data.userId,
        title: data.title,
        message: data.message,
        type: data.type,
        link: data.link || null,
        referenceId: data.referenceId || null,
        referenceType: data.referenceType || null,
        isRead: false
      }
    })
    
    console.log(`✅ Notification sent to user: ${data.userId}`)
  } catch (error) {
    console.error('Failed to send notification:', error)
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const employeeId = searchParams.get('employeeId')
    const dept = searchParams.get('dept')
    const status = searchParams.get('status')
    
    console.log('GET /api/leave - employeeId:', employeeId, 'dept:', dept, 'status:', status)
    
    let where: any = {}
    
    if (employeeId) {
      where.employeeId = employeeId
    }
    
    if (dept) {
      where.dept = dept
    }
    
    if (status) {
      where.status = status
    }
    
    console.log('Query where clause:', JSON.stringify(where, null, 2))
    
    const leaveRequests = await prisma.leaveRequest.findMany({
      where,
      orderBy: { submittedOn: 'desc' }
    })
    
    // Case-insensitive filtering for employeeId
    let filteredRequests = leaveRequests
    if (employeeId) {
      filteredRequests = leaveRequests.filter(
        r => r.employeeId?.toLowerCase() === employeeId.toLowerCase()
      )
    }

    const signatureRows = filteredRequests.length ? await prisma.hROfficeConfig.findMany({
      where: { key: { in: filteredRequests.map(item => `leave_hos_signature_${item.id}`) } },
      select: { key: true, value: true },
    }) : []
    const signatures = new Map(signatureRows.map(row => [row.key, row.value]))
    filteredRequests = filteredRequests.map(item => ({ ...item, hosSignature: signatures.get(`leave_hos_signature_${item.id}`) || null }))
    
    console.log('Found ' + filteredRequests.length + ' leave requests')
    return NextResponse.json(filteredRequests)
  } catch (error) {
    console.error('Error fetching leave requests:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch leave requests', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  let requestData: any = {}
  let failureStage = 'reading the request'
  try {
    requestData = await request.json()
    const data = requestData
    
    console.log('📝 Creating leave request for employee:', data.employeeId)
    console.log('📝 Request data:', data)
    
    // Validate required fields
    if (!data.employeeId) {
      return NextResponse.json(
        { error: 'employeeId is required' },
        { status: 400 }
      )
    }
    
    if (!data.type) {
      return NextResponse.json(
        { error: 'Leave type is required' },
        { status: 400 }
      )
    }
    
    if (!data.startDate || !data.endDate) {
      return NextResponse.json(
        { error: 'Start date and end date are required' },
        { status: 400 }
      )
    }

    const startDateValue = String(data.startDate).slice(0, 10)
    const endDateValue = String(data.endDate).slice(0, 10)
    if (startDateValue < getMinStartDate(data.type as LeaveTypeKey)) {
      return NextResponse.json({ error: `Leave must start at least 14 days ahead, except sick leave which may start today (${getMinStartDate(data.type as LeaveTypeKey)}).` }, { status: 400 })
    }
    if (endDateValue < startDateValue) {
      return NextResponse.json({ error: 'End date must be on or after the start date.' }, { status: 400 })
    }
    failureStage = 'checking the applicant profile'
    const employeeRecord = await prisma.employee.findFirst({
      where: { OR: [{ id: String(data.employeeId) }, { employeeNumber: String(data.employeeId) }, ...(data.applicantEmail ? [{ email: String(data.applicantEmail) }] : [])] },
      select: { id: true, employeeNumber: true, gender: true, isIntern: true },
    })
    const applicantGender = employeeRecord?.gender || data.gender || 'Male'
    const internRequest = data.employeeType === 'Intern' || employeeRecord?.isIntern === true
    const genderKey = String(applicantGender).toLowerCase() === 'female' ? 'Female' : 'Male'
    const allowedTypes = getAvailableLeaveTypes(genderKey, internRequest)
    if (!internRequest) {
      failureStage = 'loading leave policies'
      const configuredPolicies = await prisma.leavePolicy.findMany({ select: { type: true } })
      for (const policy of configuredPolicies) {
        const policyType = policy.type as LeaveTypeKey
        if (['bereavement', 'study', 'surrogacy'].includes(policy.type.toLowerCase())) continue
        if (policy.type.toLowerCase() === 'maternity' && genderKey !== 'Female') continue
        if (policy.type.toLowerCase() === 'paternity' && genderKey !== 'Male') continue
        if (!allowedTypes.some(type => type.toLowerCase() === policy.type.toLowerCase())) allowedTypes.push(policyType)
      }
    }
    if (!allowedTypes.includes(data.type as LeaveTypeKey)) {
      return NextResponse.json({ error: 'This leave type is not available for the applicant.' }, { status: 400 })
    }
    
    // 🔥 CRITICAL FIX: Use the ID from the client or generate one
    let clientId = data.id
    
    // 🔥 Check if this ID was already processed recently
    if (clientId && processedIds.has(clientId)) {
      console.log(`⚠️ Request with ID ${clientId} already processed recently, returning...`)
      // Try to find and return the existing request
      const existing = await prisma.leaveRequest.findUnique({
        where: { id: clientId }
      })
      if (existing) {
        console.log(`✅ Found existing request with ID ${clientId}`)
        return NextResponse.json({
          ...existing,
          startDate: existing.startDate.toISOString().split('T')[0],
          endDate: existing.endDate.toISOString().split('T')[0],
          submittedOn: existing.submittedOn.toISOString().split('T')[0],
          hodApprovedOn: existing.hodApprovedOn ? existing.hodApprovedOn.toISOString().split('T')[0] : null,
          hosApprovedOn: existing.hosApprovedOn ? existing.hosApprovedOn.toISOString().split('T')[0] : null,
          approvedOn: existing.approvedOn ? existing.approvedOn.toISOString().split('T')[0] : null,
          reviewDate: existing.reviewDate ? existing.reviewDate.toISOString().split('T')[0] : null,
        }, { status: 200 })
      }
    }
    
    // 🔥 Check if there's already a pending request with this ID
    if (clientId && pendingRequests.has(clientId)) {
      console.log(`⚠️ Request with ID ${clientId} is already being processed, waiting for result...`)
      try {
        const result = await pendingRequests.get(clientId)
        return NextResponse.json(result, { status: 201 })
      } catch (error) {
        console.error('❌ Error from pending request:', error)
        // Continue to create a new one
      }
    }
    
    // Generate a unique ID if not provided
    let id = clientId || 'LR-' + Date.now() + '-' + Math.random().toString(36).substring(2, 8).toUpperCase()
    
    // 🔥 Check if ID already exists in database
    failureStage = 'checking for a duplicate request'
    const existing = await prisma.leaveRequest.findUnique({
      where: { id }
    })
    
    if (existing) {
      console.log(`⚠️ Request with ID ${id} already exists in database`)
      // Return the existing request
      return NextResponse.json({
        ...existing,
        startDate: existing.startDate.toISOString().split('T')[0],
        endDate: existing.endDate.toISOString().split('T')[0],
        submittedOn: existing.submittedOn.toISOString().split('T')[0],
        hodApprovedOn: existing.hodApprovedOn ? existing.hodApprovedOn.toISOString().split('T')[0] : null,
        hosApprovedOn: existing.hosApprovedOn ? existing.hosApprovedOn.toISOString().split('T')[0] : null,
        approvedOn: existing.approvedOn ? existing.approvedOn.toISOString().split('T')[0] : null,
        reviewDate: existing.reviewDate ? existing.reviewDate.toISOString().split('T')[0] : null,
      }, { status: 200 })
    }

    // 🔥 If no ID was provided, generate one with a timestamp
    if (!clientId) {
      id = 'LV' + String(Math.floor(Math.random() * 1000)).padStart(3, '0') + '-' + Date.now()
      console.log(`📝 Generated new ID: ${id}`)
    }
    
    // 🔥 Mark this ID as being processed
    if (clientId) {
      processedIds.add(clientId)
    }
    
    // 🔥 Create the actual request with a promise to handle deduplication
    const createPromise = (async () => {
      const employeeId = data.employeeId.trim()
      const requestedDays = Number(data.days)
      if (!Number.isFinite(requestedDays) || requestedDays <= 0) {
        throw new Error('Days requested must be a positive number.')
      }
      const submittedOn = data.submittedOn ? new Date(data.submittedOn) : new Date()
      if (Number.isNaN(submittedOn.getTime())) throw new Error('Submitted date is invalid.')
      failureStage = 'saving the leave request'
      const yearStart = new Date(submittedOn.getFullYear(), 0, 1)
      const nextYearStart = new Date(submittedOn.getFullYear() + 1, 0, 1)
      const referenceCount = await prisma.leaveRequest.count({ where: { submittedOn: { gte: yearStart, lt: nextYearStart } } })
      const reference = data.reference || `LV/${submittedOn.getFullYear()}/${String(referenceCount + 1).padStart(5, '0')}`
      
      const leaveRequest = await prisma.leaveRequest.create({
        data: {
          id: id,
          reference,
          employeeId: employeeId,
          employeeName: data.employeeName || 'Unknown',
          dept: data.dept || 'General',
          position: data.position || 'Employee',
          employeeType: data.employeeType || 'Employee',
          gender: applicantGender,
          type: data.type,
          startDate: new Date(data.startDate),
          endDate: new Date(data.endDate),
          days: Math.round(requestedDays),
          reason: data.reason || null,
          status: data.status || 'Pending',
          submittedOn,
          dutyDelegate: data.dutyDelegate || null,
          handoverNotes: data.handoverNotes || null,
          contactWhileAway: data.contactWhileAway || null,
          addressWhileAway: data.addressWhileAway || null,
          payrollNumber: data.payrollNumber || null,
          applicantLeaveAddress: data.applicantLeaveAddress || null,
          previousLeaveFrom: data.previousLeaveFrom ? new Date(data.previousLeaveFrom) : null,
          previousLeaveTo: data.previousLeaveTo ? new Date(data.previousLeaveTo) : null,
          salaryPaymentMethod: data.salaryPaymentMethod || null,
          salaryPaymentAddress: data.salaryPaymentAddress || null,
          salaryPaymentStation: data.salaryPaymentStation || null,
          leaveAllowanceRequested: data.leaveAllowanceRequested ?? null,
          salaryAdvanceRequested: data.salaryAdvanceRequested ?? null,
          applicantSignature: data.applicantSignature || null,
          hodSignature: data.hodSignature || null,
          hodDesignation: data.hodDesignation || null,
          hodRecommendation: data.hodRecommendation || null,
          hodRecommendationDetails: data.hodRecommendationDetails || null,
          supportingDocumentName: data.supportingDocumentName || null,
          hasDocument: data.hasDocument || false,
          hodApprovedBy: data.hodApprovedBy || null,
          hodApprovedOn: data.hodApprovedOn ? new Date(data.hodApprovedOn) : null,
          hosApprovedBy: data.hosApprovedBy || null,
          hosApprovedOn: data.hosApprovedOn ? new Date(data.hosApprovedOn) : null,
          hosComment: data.hosComment || null,
          approvedBy: data.approvedBy || null,
          approvedOn: data.approvedOn ? new Date(data.approvedOn) : null,
          rejectionReason: data.rejectionReason || null,
          rejectedBy: data.rejectedBy || null,
          rejectedStage: data.rejectedStage || null,
          reviewRequested: data.reviewRequested || false,
          reviewComment: data.reviewComment || null,
          reviewNewStart: data.reviewNewStart || null,
          reviewNewEnd: data.reviewNewEnd || null,
          reviewBy: data.reviewBy || null,
          reviewDate: data.reviewDate ? new Date(data.reviewDate) : null,
        }
      })
      
      console.log('✅ Leave request created:', leaveRequest.id)
      console.log('✅ Employee ID stored:', leaveRequest.employeeId)
      
      // HOD leave requests bypass departmental approval and go straight to HOS.
      try {
        if (data.requestorRole === 'HOD') {
          const hosUsers = await prisma.user.findMany({ where: { role: { in: ['hos', 'HOS'] }, isActive: true }, select: { id: true } })
          if (hosUsers.length) await Promise.all(hosUsers.map(hos => sendNotification({ userId: hos.id, title: 'HOD leave request awaiting your approval', message: `${leaveRequest.employeeName} submitted a ${leaveRequest.type} leave request (${leaveRequest.startDate.toISOString().split('T')[0]} to ${leaveRequest.endDate.toISOString().split('T')[0]}).`, type: 'leave', link: '/hos/requests', referenceId: leaveRequest.id, referenceType: 'leave_request' })))
          console.log(`📬 HOS notified for HOD leave request: ${leaveRequest.id}`)
        } else {
          const hod = await getHODForEmployee(employeeId)
          if (hod) await sendNotification({ userId: hod.id, title: 'New leave request awaiting your approval', message: `${leaveRequest.employeeName} submitted a ${leaveRequest.type} leave request (${leaveRequest.startDate.toISOString().split('T')[0]} to ${leaveRequest.endDate.toISOString().split('T')[0]}).`, type: 'leave', link: '/hod/requests', referenceId: leaveRequest.id, referenceType: 'leave_request' })
          else console.warn('⚠️ No HOD found for employee, skipped HOD notification')
        }
      } catch (notifyError) {
        console.error('❌ Failed to send HOD notification:', notifyError)
      }
      
      await sendApplicantWorkflowEmail({
        employeeId,
        name: leaveRequest.employeeName,
        fallbackEmail: data.applicantEmail,
        subject: `Leave request ${leaveRequest.reference} submitted`,
        message: data.requestorRole === 'HOD'
          ? `Your ${leaveRequest.type} leave request was submitted and sent to the Head of Secretariat for approval.`
          : `Your ${leaveRequest.type} leave request was submitted and sent for approval.`,
        link: `/leave/${encodeURIComponent(leaveRequest.id)}`,
      })

      // Clean up after successful creation
      if (clientId) {
        pendingRequests.delete(clientId)
        // Keep in processedIds for a while to prevent duplicates
        setTimeout(() => {
          processedIds.delete(clientId)
        }, 10000) // Keep for 10 seconds
      }
      
      return {
        ...leaveRequest,
        startDate: leaveRequest.startDate.toISOString().split('T')[0],
        endDate: leaveRequest.endDate.toISOString().split('T')[0],
        submittedOn: leaveRequest.submittedOn.toISOString().split('T')[0],
        hodApprovedOn: leaveRequest.hodApprovedOn ? leaveRequest.hodApprovedOn.toISOString().split('T')[0] : null,
        hosApprovedOn: leaveRequest.hosApprovedOn ? leaveRequest.hosApprovedOn.toISOString().split('T')[0] : null,
        approvedOn: leaveRequest.approvedOn ? leaveRequest.approvedOn.toISOString().split('T')[0] : null,
        reviewDate: leaveRequest.reviewDate ? leaveRequest.reviewDate.toISOString().split('T')[0] : null,
        reviewNewStart: leaveRequest.reviewNewStart ? leaveRequest.reviewNewStart.toISOString().split('T')[0] : null,
        reviewNewEnd: leaveRequest.reviewNewEnd ? leaveRequest.reviewNewEnd.toISOString().split('T')[0] : null,
      }
    })()
    
    // Store the promise if there's a client ID
    if (clientId) {
      pendingRequests.set(clientId, createPromise)
    }
    
    const result = await createPromise
    return NextResponse.json(result, { status: 201 })
    
  } catch (error) {
    console.error('❌ Error creating leave request:', error)
    
    // Clean up on error
    if (requestData.id) {
      pendingRequests.delete(requestData.id)
      processedIds.delete(requestData.id)
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to create leave request',
        stage: failureStage,
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const data = await request.json()
    
    if (!data.id) {
      return NextResponse.json(
        { error: 'Leave request ID is required' },
        { status: 400 }
      )
    }
    
    console.log('Updating leave request:', data.id)
    console.log('📝 Update data received:', data)
    
    // Check if leave request exists
    const existing = await prisma.leaveRequest.findUnique({
      where: { id: data.id }
    })
    
    if (!existing) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      )
    }

    if (data.status === 'HOD Approved') {
      const recommendation = data.hodRecommendation || existing.hodRecommendation;
      const details = String(data.hodRecommendationDetails ?? existing.hodRecommendationDetails ?? '').trim();
      if (!['recommended', 'not-recommended'].includes(String(recommendation)) || !details) {
        return NextResponse.json({ error: 'Select an HOD recommendation and enter the duty arrangements or reason before forwarding this request.' }, { status: 400 });
      }
    }
    
    // 🔥 FIX: Build update data with proper date handling
    const updateData: any = {}
    
    // Only include fields that are provided and not undefined
    if (data.employeeId !== undefined) updateData.employeeId = data.employeeId
    if (data.employeeName !== undefined) updateData.employeeName = data.employeeName
    if (data.dept !== undefined) updateData.dept = data.dept
    if (data.position !== undefined) updateData.position = data.position
    if (data.employeeType !== undefined) updateData.employeeType = data.employeeType
    if (data.gender !== undefined) updateData.gender = data.gender
    if (data.type !== undefined) updateData.type = data.type
    
    // Handle dates properly
    if (data.startDate !== undefined) {
      updateData.startDate = data.startDate ? new Date(data.startDate) : undefined
    }
    if (data.endDate !== undefined) {
      updateData.endDate = data.endDate ? new Date(data.endDate) : undefined
    }
    if (data.days !== undefined) updateData.days = data.days
    if (data.reason !== undefined) updateData.reason = data.reason
    if (data.status !== undefined) updateData.status = data.status
    if (data.submittedOn !== undefined) {
      updateData.submittedOn = data.submittedOn ? new Date(data.submittedOn) : undefined
    }
    if (data.dutyDelegate !== undefined) updateData.dutyDelegate = data.dutyDelegate
    if (data.handoverNotes !== undefined) updateData.handoverNotes = data.handoverNotes
    if (data.contactWhileAway !== undefined) updateData.contactWhileAway = data.contactWhileAway
    if (data.addressWhileAway !== undefined) updateData.addressWhileAway = data.addressWhileAway
    if (data.payrollNumber !== undefined) updateData.payrollNumber = data.payrollNumber
    if (data.applicantLeaveAddress !== undefined) updateData.applicantLeaveAddress = data.applicantLeaveAddress
    if (data.previousLeaveFrom !== undefined) updateData.previousLeaveFrom = data.previousLeaveFrom ? new Date(data.previousLeaveFrom) : null
    if (data.previousLeaveTo !== undefined) updateData.previousLeaveTo = data.previousLeaveTo ? new Date(data.previousLeaveTo) : null
    if (data.salaryPaymentMethod !== undefined) updateData.salaryPaymentMethod = data.salaryPaymentMethod
    if (data.salaryPaymentAddress !== undefined) updateData.salaryPaymentAddress = data.salaryPaymentAddress
    if (data.salaryPaymentStation !== undefined) updateData.salaryPaymentStation = data.salaryPaymentStation
    if (data.leaveAllowanceRequested !== undefined) updateData.leaveAllowanceRequested = data.leaveAllowanceRequested
    if (data.salaryAdvanceRequested !== undefined) updateData.salaryAdvanceRequested = data.salaryAdvanceRequested
    if (data.applicantSignature !== undefined) updateData.applicantSignature = data.applicantSignature
    if (data.hodSignature !== undefined) updateData.hodSignature = data.hodSignature
    if (data.hodDesignation !== undefined) updateData.hodDesignation = data.hodDesignation
    if (data.hodRecommendation !== undefined) updateData.hodRecommendation = data.hodRecommendation
    if (data.hodRecommendationDetails !== undefined) updateData.hodRecommendationDetails = data.hodRecommendationDetails
    if (data.hasDocument !== undefined) updateData.hasDocument = data.hasDocument
    
    // 🔥 FIX: Handle review fields properly - ensure they are saved
    if (data.reviewComment !== undefined) updateData.reviewComment = data.reviewComment
    if (data.reviewRequested !== undefined) updateData.reviewRequested = data.reviewRequested
    if (data.reviewBy !== undefined) updateData.reviewBy = data.reviewBy
    if (data.reviewDate !== undefined) {
      updateData.reviewDate = data.reviewDate ? new Date(data.reviewDate) : null
    }
    
    // 🔥 FIX: Handle review dates properly - convert string to Date with time component
    if (data.reviewNewStart !== undefined) {
      updateData.reviewNewStart = data.reviewNewStart ? new Date(data.reviewNewStart + 'T00:00:00.000Z') : null
    }
    if (data.reviewNewEnd !== undefined) {
      updateData.reviewNewEnd = data.reviewNewEnd ? new Date(data.reviewNewEnd + 'T00:00:00.000Z') : null
    }
    
    // HOD fields
    if (data.hodApprovedBy !== undefined) updateData.hodApprovedBy = data.hodApprovedBy
    if (data.hodApprovedOn !== undefined) {
      updateData.hodApprovedOn = data.hodApprovedOn ? new Date(data.hodApprovedOn) : null
    }
    
    // HOS fields
    if (data.hosApprovedBy !== undefined) updateData.hosApprovedBy = data.hosApprovedBy
    if (data.hosApprovedOn !== undefined) {
      updateData.hosApprovedOn = data.hosApprovedOn ? new Date(data.hosApprovedOn) : null
    }
    if (data.hosComment !== undefined) updateData.hosComment = data.hosComment
    
    // HR fields
    if (data.approvedBy !== undefined) updateData.approvedBy = data.approvedBy
    if (data.approvedOn !== undefined) {
      updateData.approvedOn = data.approvedOn ? new Date(data.approvedOn) : null
    }
    
    // Rejection fields
    if (data.rejectionReason !== undefined) updateData.rejectionReason = data.rejectionReason
    if (data.rejectedBy !== undefined) updateData.rejectedBy = data.rejectedBy
    if (data.rejectedStage !== undefined) updateData.rejectedStage = data.rejectedStage
    
    console.log('📝 Final update data to Prisma:', updateData)
    
    const hasHOSSignature = Object.prototype.hasOwnProperty.call(data, 'hosSignature')
    const leaveRequest = await prisma.$transaction(async tx => {
      const updated = await tx.leaveRequest.update({ where: { id: data.id }, data: updateData })
      if (hasHOSSignature) {
        const key = `leave_hos_signature_${data.id}`
        const value = typeof data.hosSignature === 'string' && data.hosSignature.startsWith('data:image/') ? data.hosSignature : null
        await tx.hROfficeConfig.upsert({ where: { key }, create: { key, value }, update: { value } })
      }
      return updated
    })
    
    if (existing.status !== leaveRequest.status) {
      const isReview = leaveRequest.status === 'Pending Review'
      const message = isReview
        ? `${leaveRequest.reviewBy || 'Your reviewer'} requested changes to your ${leaveRequest.type} leave request.${leaveRequest.reviewComment ? ` Review note: ${leaveRequest.reviewComment}` : ''}`
        : leaveRequest.status === 'HOD Approved'
          ? `Your ${leaveRequest.type} leave request has been approved by your HOD and forwarded to the Head of Secretariat.`
          : leaveRequest.status === 'HOS Approved'
            ? `Your ${leaveRequest.type} leave request has been approved by the Head of Secretariat and forwarded to HR. Your leave application form and leave computation form are available to download in your leave portal.`
            : leaveRequest.status === 'Approved'
              ? `Your ${leaveRequest.type} leave request has received final approval from HR.`
              : leaveRequest.status === 'Rejected'
                ? `Your ${leaveRequest.type} leave request was rejected.${leaveRequest.rejectionReason ? ` Reason: ${leaveRequest.rejectionReason}` : ''}`
                : `Your ${leaveRequest.type} leave request status is now ${leaveRequest.status}.`
      await sendApplicantWorkflowEmail({ employeeId: leaveRequest.employeeId, name: leaveRequest.employeeName, subject: `Leave request ${leaveRequest.reference}: ${isReview ? 'review requested' : leaveRequest.status}`, message, link: `/leave/${encodeURIComponent(leaveRequest.id)}` })
      if (leaveRequest.status === 'HOS Approved') {
        try {
          const employee = await prisma.employee.findFirst({ where: { OR: [{ id: leaveRequest.employeeId }, { employeeNumber: leaveRequest.employeeId }] }, select: { employeeNumber: true, email: true } });
          const applicant = employee ? await prisma.user.findFirst({ where: { OR: [{ employeeId: employee.employeeNumber }, { email: employee.email }] }, select: { id: true } }) : null;
          const hrUsers = await prisma.user.findMany({ where: { role: { in: ['hr', 'HR', 'admin'] }, isActive: true }, select: { id: true } });
          const recipients = [...hrUsers.map(user => ({ userId: user.id, title: 'Approved leave forms ready', message: `${leaveRequest.employeeName}'s leave application and computation forms are available in HR leave management.`, type: 'leave', link: '/hr/leave', referenceId: leaveRequest.id, referenceType: 'leave_request' })), ...(applicant ? [{ userId: applicant.id, title: 'Leave forms ready to download', message: 'Your approved leave application form and leave computation form are available in your leave portal.', type: 'leave', link: `/leave/${encodeURIComponent(leaveRequest.id)}`, referenceId: leaveRequest.id, referenceType: 'leave_request' }] : [])];
          if (recipients.length) await prisma.notification.createMany({ data: recipients });
        } catch (notificationError) { console.error('Unable to notify HR and applicant that approved leave forms are ready:', notificationError); }
      }
    }

    console.log('✅ Leave request updated:', leaveRequest.id)
    console.log('📝 Updated review fields:', {
      reviewRequested: leaveRequest.reviewRequested,
      reviewComment: leaveRequest.reviewComment,
      reviewBy: leaveRequest.reviewBy,
      reviewDate: leaveRequest.reviewDate,
      reviewNewStart: leaveRequest.reviewNewStart,
      reviewNewEnd: leaveRequest.reviewNewEnd,
      status: leaveRequest.status
    })
    
    const signatureConfig = await prisma.hROfficeConfig.findUnique({ where: { key: `leave_hos_signature_${leaveRequest.id}` }, select: { value: true } })
    return NextResponse.json({
      ...leaveRequest,
      hosSignature: signatureConfig?.value || null,
      startDate: leaveRequest.startDate.toISOString().split('T')[0],
      endDate: leaveRequest.endDate.toISOString().split('T')[0],
      submittedOn: leaveRequest.submittedOn.toISOString().split('T')[0],
      hodApprovedOn: leaveRequest.hodApprovedOn ? leaveRequest.hodApprovedOn.toISOString().split('T')[0] : null,
      hosApprovedOn: leaveRequest.hosApprovedOn ? leaveRequest.hosApprovedOn.toISOString().split('T')[0] : null,
      approvedOn: leaveRequest.approvedOn ? leaveRequest.approvedOn.toISOString().split('T')[0] : null,
      reviewDate: leaveRequest.reviewDate ? leaveRequest.reviewDate.toISOString().split('T')[0] : null,
      reviewNewStart: leaveRequest.reviewNewStart ? leaveRequest.reviewNewStart.toISOString().split('T')[0] : null,
      reviewNewEnd: leaveRequest.reviewNewEnd ? leaveRequest.reviewNewEnd.toISOString().split('T')[0] : null,
    })
  } catch (error) {
    console.error('Error updating leave request:', error)
    return NextResponse.json(
      { 
        error: 'Failed to update leave request', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json(
        { error: 'Leave request ID is required' },
        { status: 400 }
      )
    }
    
    console.log('Deleting leave request:', id)
    
    // Check if leave request exists
    const existing = await prisma.leaveRequest.findUnique({
      where: { id }
    })
    
    if (!existing) {
      return NextResponse.json(
        { error: 'Leave request not found' },
        { status: 404 }
      )
    }
    
    await prisma.leaveRequest.delete({
      where: { id }
    })
    
    // Clean up from deduplication sets
    processedIds.delete(id)
    pendingRequests.delete(id)
    
    console.log('✅ Leave request deleted:', id)
    
    return NextResponse.json({ 
      success: true, 
      message: 'Leave request deleted successfully' 
    })
  } catch (error) {
    console.error('Error deleting leave request:', error)
    return NextResponse.json(
      { 
        error: 'Failed to delete leave request', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    )
  }
}
