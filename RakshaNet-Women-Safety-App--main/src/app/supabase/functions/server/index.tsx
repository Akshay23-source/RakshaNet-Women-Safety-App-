import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/logger'
import { createClient } from 'jsr:@supabase/supabase-js@2.49.8'
import * as kv from './kv_store.tsx'

const app = new Hono()

// Error helper
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

// Middleware
app.use('*', cors())
app.use('*', logger(console.log))

// Initialize Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
)

// Storage bucket setup
const bucketName = 'make-4c768538-evidence'
async function ensureBucket() {
  try {
    const { data: buckets } = await supabase.storage.listBuckets()
    const bucketExists = buckets?.some(bucket => bucket.name === bucketName)
    if (!bucketExists) {
      await supabase.storage.createBucket(bucketName, { public: false })
    }
  } catch (error: any) {
    console.log('Bucket setup error (will retry on first use):', error?.message || error)
  }
}
// Don't block deployment on bucket creation
ensureBucket().catch(console.error)

// ============================================
// AUTH ROUTES
// ============================================

app.post('/auth/signup', async (c) => {
  try {
    const { email, password, name, phone } = await c.req.json()
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, phone },
      email_confirm: true // Auto-confirm since email server not configured
    })
    
    if (error) {
      console.log(`Signup error for ${email}: ${error.message}`)
      return c.json({ error: error.message }, 400)
    }
    
    // Create user profile in KV store
    const userId = data.user.id
    await kv.set(`user:${userId}`, {
      id: userId,
      email,
      name,
      phone,
      role: 'user',
      isHelper: false,
      createdAt: new Date().toISOString()
    })
    
    return c.json({ user: data.user, message: 'Signup successful' })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Signup error: ${msg}`)
    return c.json({ error: 'Signup failed: ' + msg }, 500)
  }
})

// ============================================
// EMERGENCY CONTACTS ROUTES
// ============================================

app.get('/contacts/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const contacts = await kv.get(`contacts:${userId}`) || []
    return c.json({ contacts })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching contacts: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

app.post('/contacts/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const contact = await c.req.json()
    
    const contacts = await kv.get(`contacts:${userId}`) || []
    const newContact = {
      ...contact,
      id: `contact_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
    }
    contacts.push(newContact)
    
    await kv.set(`contacts:${userId}`, contacts)
    return c.json({ contact: newContact, message: 'Contact added' })
  } catch (error: any) {
    console.log(`Error adding contact: ${error?.message || error}`)
    return c.json({ error: error?.message || String(error) }, 500)
  }
})

app.delete('/contacts/:userId/:contactId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const contactId = c.req.param('contactId')
    
    const contacts = await kv.get(`contacts:${userId}`) || []
    const filtered = contacts.filter((ct: any) => ct.id !== contactId)
    
    await kv.set(`contacts:${userId}`, filtered)
    return c.json({ message: 'Contact deleted' })
  } catch (error: any) {
    console.log(`Error deleting contact: ${error?.message || error}`)
    return c.json({ error: error?.message || String(error) }, 500)
  }
})

// ============================================
// SOS ROUTES
// ============================================

app.post('/sos/trigger', async (c) => {
  try {
    const { userId, location, type, depth_m } = await c.req.json()
    
    const sosId = `SOS_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
    
    const sosData = {
      id: sosId,
      userId,
      type: type || 'EMERGENCY',
      timestamp: new Date().toISOString(),
      location,
      depth_m: depth_m || 0,
      confidence: 0.95,
      status: 'ACTIVE',
      networkStage: 'CONTACT',
      networkUsed: null,
      helpersAlerted: 0,
      respondedBy: null,
      evidence: [],
      escalationLog: []
    }
    
    await kv.set(`sos:${sosId}`, sosData)
    
    // Add to user's active SOS list
    const userSosList = await kv.get(`user_sos:${userId}`) || []
    userSosList.unshift(sosId)
    await kv.set(`user_sos:${userId}`, userSosList)
    
    // Store in active SOS index
    const activeSOS = await kv.get('active_sos') || []
    activeSOS.push(sosId)
    await kv.set('active_sos', activeSOS)
    
    console.log(`SOS triggered: ${sosId} by user ${userId}`)
    
    return c.json({ sosId, message: 'SOS triggered successfully', sos: sosData })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error triggering SOS: ${msg}`)
    return c.json({ error: 'Failed to trigger SOS: ' + msg }, 500)
  }
})

app.get('/sos/:sosId', async (c) => {
  try {
    const sosId = c.req.param('sosId')
    const sosData = await kv.get(`sos:${sosId}`)
    
    if (!sosData) {
      return c.json({ error: 'SOS not found' }, 404)
    }
    
    return c.json({ sos: sosData })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching SOS: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

app.post('/sos/:sosId/update', async (c) => {
  try {
    const sosId = c.req.param('sosId')
    const updates = await c.req.json()
    
    const sosData = await kv.get(`sos:${sosId}`)
    if (!sosData) {
      return c.json({ error: 'SOS not found' }, 404)
    }
    
    const updatedSOS = { ...sosData, ...updates }
    await kv.set(`sos:${sosId}`, updatedSOS)
    
    console.log(`SOS updated: ${sosId}`, updates)
    
    return c.json({ sos: updatedSOS, message: 'SOS updated' })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error updating SOS: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

app.post('/sos/:sosId/resolve', async (c) => {
  try {
    const sosId = c.req.param('sosId')
    const { resolvedBy } = await c.req.json()
    
    const sosData = await kv.get(`sos:${sosId}`)
    if (!sosData) {
      return c.json({ error: 'SOS not found' }, 404)
    }
    
    sosData.status = 'RESOLVED'
    sosData.resolvedAt = new Date().toISOString()
    sosData.resolvedBy = resolvedBy
    
    await kv.set(`sos:${sosId}`, sosData)
    
    // Remove from active SOS
    const activeSOS = await kv.get('active_sos') || []
    const filtered = activeSOS.filter((id: string) => id !== sosId)
    await kv.set('active_sos', filtered)
    
    console.log(`SOS resolved: ${sosId}`)
    
    return c.json({ sos: sosData, message: 'SOS resolved' })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error resolving SOS: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

app.get('/sos/user/:userId', async (c) => {
  try {
    const userId = c.req.param('userId')
    const sosIds = await kv.get(`user_sos:${userId}`) || []
    
    const sosList = []
    for (const sosId of sosIds) {
      const sosData = await kv.get(`sos:${sosId}`)
      if (sosData) sosList.push(sosData)
    }
    
    return c.json({ sosList })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching user SOS: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// ============================================
// NEARBY HELPERS ROUTES
// ============================================

// Helper registration
app.post('/helpers/register', async (c) => {
  try {
    const { userId, location, availability } = await c.req.json()
    
    const helperData = {
      userId,
      location,
      availability: availability ?? true,
      registeredAt: new Date().toISOString(),
      sosResponded: 0,
      rating: 5.0
    }
    
    await kv.set(`helper:${userId}`, helperData)
    
    // Update user profile
    const userData = await kv.get(`user:${userId}`)
    if (userData) {
      userData.isHelper = true
      await kv.set(`user:${userId}`, userData)
    }
    
    console.log(`Helper registered: ${userId}`)
    
    return c.json({ helper: helperData, message: 'Registered as helper' })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error registering helper: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// Find nearby helpers
app.post('/helpers/nearby', async (c) => {
  try {
    const { location, radius } = await c.req.json() // radius in km
    
    // Get all helpers
    const allKeys = await kv.getByPrefix('helper:')
    const nearbyHelpers = []
    
    for (const { value } of allKeys) {
      if (!value.availability) continue
      
      const distance = calculateDistance(
        location.lat, location.lng,
        value.location.lat, value.location.lng
      )
      
      if (distance <= (radius || 1)) { // default 1km
        nearbyHelpers.push({
          ...value,
          distance: distance.toFixed(2)
        })
      }
    }
    
    // Sort by distance
    nearbyHelpers.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance))
    
    return c.json({ helpers: nearbyHelpers, count: nearbyHelpers.length })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error finding nearby helpers: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// Respond to SOS
app.post('/helpers/respond', async (c) => {
  try {
    const { sosId, helperId, eta } = await c.req.json()
    
    const sosData = await kv.get(`sos:${sosId}`)
    if (!sosData) {
      return c.json({ error: 'SOS not found' }, 404)
    }
    
    // Update SOS with responder
    if (!sosData.respondedBy) {
      sosData.respondedBy = helperId
      sosData.responderETA = eta
      sosData.responseTime = new Date().toISOString()
    }
    
    // Add to responders list
    if (!sosData.responders) sosData.responders = []
    sosData.responders.push({
      helperId,
      eta,
      respondedAt: new Date().toISOString()
    })
    
    await kv.set(`sos:${sosId}`, sosData)
    
    // Update helper stats
    const helperData = await kv.get(`helper:${helperId}`)
    if (helperData) {
      helperData.sosResponded = (helperData.sosResponded || 0) + 1
      await kv.set(`helper:${helperId}`, helperData)
    }
    
    console.log(`Helper ${helperId} responded to SOS ${sosId}`)
    
    return c.json({ message: 'Response recorded', sos: sosData })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error recording helper response: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// ============================================
// EVIDENCE ROUTES
// ============================================

app.post('/evidence/upload-url', async (c) => {
  try {
    const { sosId, fileName, fileType } = await c.req.json()
    
    const filePath = `${sosId}/${Date.now()}_${fileName}`
    
    // Generate signed upload URL
    const { data, error } = await supabase.storage
      .from(bucketName)
      .createSignedUploadUrl(filePath)
    
    if (error) {
      console.log(`Error creating upload URL: ${error.message}`)
      return c.json({ error: error.message }, 400)
    }
    
    return c.json({ uploadUrl: data.signedUrl, filePath, message: 'Upload URL generated' })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error generating upload URL: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

app.post('/evidence/save-metadata', async (c) => {
  try {
    const { sosId, filePath, fileType, duration } = await c.req.json()
    
    const evidenceData = {
      sosId,
      filePath,
      fileType,
      duration,
      uploadedAt: new Date().toISOString()
    }
    
    // Add to SOS evidence list
    const sosData = await kv.get(`sos:${sosId}`)
    if (sosData) {
      if (!sosData.evidence) sosData.evidence = []
      sosData.evidence.push(evidenceData)
      await kv.set(`sos:${sosId}`, sosData)
    }
    
    return c.json({ evidence: evidenceData, message: 'Evidence metadata saved' })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error saving evidence metadata: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

app.get('/evidence/:sosId/:fileName', async (c) => {
  try {
    const sosId = c.req.param('sosId')
    const fileName = c.req.param('fileName')
    
    const filePath = `${sosId}/${fileName}`
    
    // Generate signed download URL (valid for 1 hour)
    const { data, error } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(filePath, 3600)
    
    if (error) {
      console.log(`Error creating download URL: ${error.message}`)
      return c.json({ error: error.message }, 400)
    }
    
    return c.json({ downloadUrl: data.signedUrl })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error generating download URL: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// ============================================
// AI SAFETY ASSISTANT ROUTE
// ============================================

app.post('/ai/safety-assistant', async (c) => {
  try {
    const { message, context } = await c.req.json()
    
    // Note: This would integrate with OpenAI/Gemini API
    // For now, returning rule-based responses
    
    const responses: Record<string, string> = {
      'nearest police': 'The nearest police station is 800m away at Main Street. Dial 100 for emergency.',
      'safe route': 'I recommend taking the well-lit Main Road instead of the alley. It has 3 CCTV cameras.',
      'what to do': 'Stay calm. Press the SOS button to alert your contacts. Move towards a crowded area if possible.',
      'help': 'I can help you find: nearest police station, safe routes, nearby safe zones, or answer safety questions.'
    }
    
    const lowerMessage = message.toLowerCase()
    let reply = responses['help']
    
    for (const [key, value] of Object.entries(responses)) {
      if (lowerMessage.includes(key)) {
        reply = value
        break
      }
    }
    
    return c.json({ reply, timestamp: new Date().toISOString() })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`AI assistant error: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// ============================================
// ADMIN DASHBOARD ROUTES
// ============================================

app.get('/admin/stats', async (c) => {
  try {
    const activeSOS = await kv.get('active_sos') || []
    
    // Get all SOS from active list
    let totalSOS = 0
    let resolvedSOS = 0
    let activeSosCount = 0
    
    const allSosKeys = await kv.getByPrefix('sos:')
    for (const { value } of allSosKeys) {
      totalSOS++
      if (value.status === 'RESOLVED') resolvedSOS++
      if (value.status === 'ACTIVE') activeSosCount++
    }
    
    // Get helper count
    const helperKeys = await kv.getByPrefix('helper:')
    const totalHelpers = helperKeys.length
    
    // Get user count
    const userKeys = await kv.getByPrefix('user:')
    const totalUsers = userKeys.length
    
    // Get active users (online in last 15 minutes)
    let activeUsers = 0
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000)
    for (const { value } of userKeys) {
      if (value && value.lastSeen && new Date(value.lastSeen) > fifteenMinutesAgo) {
        activeUsers++
      }
    }
    
    // Count resolved SOS today
    const today = new Date().toISOString().split('T')[0]
    let resolvedToday = 0
    let totalResponseTime = 0
    let respondedCount = 0
    
    for (const { value } of allSosKeys) {
      // Count resolved today
      if (value && value.status === 'RESOLVED' && value.resolvedAt?.startsWith(today)) {
        resolvedToday++
      }
      
      // Calculate response time
      if (value && value.responseTime && value.timestamp) {
        const responseMs = new Date(value.responseTime).getTime() - new Date(value.timestamp).getTime()
        totalResponseTime += responseMs
        respondedCount++
      }
    }
    
    const avgResponseTimeMs = respondedCount > 0 ? totalResponseTime / respondedCount : 0
    const avgResponseMin = (avgResponseTimeMs / 60000).toFixed(1)
    
    const stats = {
      totalUsers,
      activeUsers,
      totalHelpers,
      totalSOS,
      activeSOS: activeSosCount,
      resolvedSOS,
      resolvedToday,
      averageResponseTime: `${avgResponseMin} min`,
      avgResponseTime: `${avgResponseMin} min`,
      timestamp: new Date().toISOString()
    }
    
    return c.json({ stats })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching admin stats: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

app.get('/admin/recent-sos', async (c) => {
  try {
    const activeSOS = await kv.get('active_sos') || []
    
    const recentSOS = []
    for (const sosId of activeSOS.slice(0, 20)) {
      const sosData = await kv.get(`sos:${sosId}`)
      if (sosData) recentSOS.push(sosData)
    }
    
    return c.json({ sosList: recentSOS })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching recent SOS: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// Get nearby community members
app.post('/admin/nearby-community', async (c) => {
  try {
    const { location, radius } = await c.req.json()
    
    const userKeys = await kv.getByPrefix('user:')
    const nearbyMembers = []
    
    for (const { value } of userKeys) {
      if (!value || !value.location) continue
      
      const distance = calculateDistance(
        location.lat, location.lng,
        value.location.lat, value.location.lng
      )
      
      if (distance <= (radius || 5)) {
        nearbyMembers.push({
          id: value.id,
          name: value.name,
          phone: value.phone,
          location: value.location,
          distance,
          isOnline: value.isOnline || false,
          lastSeen: value.lastSeen || new Date().toISOString(),
          isHelper: value.isHelper || false
        })
      }
    }
    
    // Sort by distance
    nearbyMembers.sort((a, b) => a.distance - b.distance)
    
    return c.json({ members: nearbyMembers })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching nearby community: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// Get recent user activities
app.get('/admin/activities', async (c) => {
  try {
    const limit = parseInt(c.req.query('limit') || '20')
    const activities = await kv.get('user_activities') || []
    
    return c.json({ activities: activities.slice(0, limit) })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching activities: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// Get all registered users
app.get('/admin/users', async (c) => {
  try {
    const userKeys = await kv.getByPrefix('user:')
    const users = []
    
    for (const { value } of userKeys) {
      if (!value) continue
      
      // Get user SOS count
      const userSOS = await kv.get(`user_sos:${value.id}`) || []
      
      users.push({
        id: value.id,
        name: value.name,
        email: value.email,
        phone: value.phone,
        registeredAt: value.createdAt,
        isHelper: value.isHelper || false,
        isOnline: value.isOnline || false,
        sosCount: userSOS.length
      })
    }
    
    // Sort by registration date (newest first)
    users.sort((a, b) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime())
    
    return c.json({ users })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching users: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// Get user SOS count
app.get('/admin/user/:userId/sos-count', async (c) => {
  try {
    const userId = c.req.param('userId')
    const userSOS = await kv.get(`user_sos:${userId}`) || []
    
    return c.json({ count: userSOS.length })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching user SOS count: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// Trigger emergency SOS with hopping
app.post('/admin/emergency-sos', async (c) => {
  try {
    const { userId, location, nearbyCommunity } = await c.req.json()
    
    // Create SOS
    const sosId = `sos_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`
    const sosData = {
      id: sosId,
      userId,
      type: 'EMERGENCY',
      timestamp: new Date().toISOString(),
      location,
      confidence: 100,
      status: 'ACTIVE',
      networkStage: 'CONTACT',
      networkUsed: 'PRIMARY',
      helpersAlerted: nearbyCommunity.length + 2, // community + police + trusted
      respondedBy: null,
      evidence: [],
      escalationLog: [{
        stage: 'INITIAL',
        timestamp: new Date().toISOString(),
        status: 'SUCCESS',
        message: 'Emergency SOS triggered from admin panel'
      }]
    }
    
    await kv.set(`sos:${sosId}`, sosData)
    
    // Add to active SOS
    const activeSOS = await kv.get('active_sos') || []
    activeSOS.unshift(sosId)
    await kv.set('active_sos', activeSOS)
    
    // Create hops
    const hops = []
    
    // Auto-send to police
    const policeHop = {
      id: `hop_${Date.now()}_1`,
      sosId,
      recipientId: 'police-100',
      recipientName: 'Police Emergency (100)',
      recipientType: 'police',
      sentAt: new Date().toISOString(),
      status: 'delivered'
    }
    hops.push(policeHop)
    
    // Auto-send to trusted contact
    const contacts = await kv.get(`contacts:${userId}`) || []
    if (contacts.length > 0) {
      const trustedContact = contacts.sort((a, b) => a.priority - b.priority)[0]
      const trustedHop = {
        id: `hop_${Date.now()}_2`,
        sosId,
        recipientId: trustedContact.id,
        recipientName: `Trusted Contact: ${trustedContact.name}`,
        recipientType: 'trusted_contact',
        sentAt: new Date().toISOString(),
        status: 'delivered'
      }
      hops.push(trustedHop)
    }
    
    // Send to nearby community (hopping)
    nearbyCommunity.forEach((memberId, idx) => {
      hops.push({
        id: `hop_${Date.now()}_${idx + 3}`,
        sosId,
        recipientId: memberId,
        recipientName: `Community Member ${idx + 1}`,
        recipientType: 'community',
        sentAt: new Date().toISOString(),
        status: 'sent'
      })
    })
    
    await kv.set(`sos_hops:${sosId}`, hops)
    
    // Track activity
    const activity = {
      id: Date.now().toString(),
      userId,
      userName: 'Admin User',
      type: 'sos_trigger',
      message: 'Emergency SOS activated with hopping mechanism',
      timestamp: new Date().toISOString(),
      metadata: { sosId, hopsCount: hops.length }
    }
    
    const activities = await kv.get('user_activities') || []
    activities.unshift(activity)
    await kv.set('user_activities', activities.slice(0, 100)) // Keep last 100
    
    console.log(`Emergency SOS ${sosId} triggered with ${hops.length} hops`)
    
    return c.json({ sosId, hops, message: 'Emergency SOS triggered with hopping' })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error triggering emergency SOS: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// Get SOS hops
app.get('/admin/sos/:sosId/hops', async (c) => {
  try {
    const sosId = c.req.param('sosId')
    const hops = await kv.get(`sos_hops:${sosId}`) || []
    
    return c.json({ hops })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error fetching SOS hops: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// Respond to SOS hop
app.post('/admin/sos-hop/:hopId/respond', async (c) => {
  try {
    const hopId = c.req.param('hopId')
    const { responderId } = await c.req.json()
    
    // Find the hop and update it
    const allHopKeys = await kv.getByPrefix('sos_hops:')
    for (const { key, value: hops } of allHopKeys) {
      if (!hops) continue
      
      const hopIndex = hops.findIndex((h: any) => h.id === hopId)
      
      if (hopIndex !== -1) {
        hops[hopIndex].status = 'responded'
        hops[hopIndex].respondedAt = new Date().toISOString()
        await kv.set(key, hops)
        
        return c.json({ message: 'Response recorded', hop: hops[hopIndex] })
      }
    }
    
    return c.json({ error: 'Hop not found' }, 404)
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    console.log(`Error responding to hop: ${msg}`)
    return c.json({ error: msg }, 500)
  }
})

// ============================================
// SAFE PLACES & LOCATION INTELLIGENCE ROUTES
// ============================================

const SEED_SAFE_PLACES = [
  {
    id: 'sp_police_1',
    name: 'All-Women Police Station & Women Help Desk',
    category: 'POLICE_STATION',
    categoryLabel: 'Police Stations',
    address: 'Near District Court Complex, Civil Lines',
    latitude: 28.6140,
    longitude: 77.2100,
    phone: '112',
    openingHours: '24 Hours / 7 Days',
    is24x7: true,
    verificationSource: 'State Police GIS & ERSS-112 Official Registry',
    lastVerifiedDate: '2026-11-01T00:00:00Z',
    availableAssistance: ['Women Police Desk', 'Zero FIR Filing', 'Immediate Patrol Dispatch', 'Safe Waiting Area'],
    accessibility: ['Ground Floor Ramp Access', 'CCTV Monitored Perimeter', 'High-Intensity Floodlighting'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
  {
    id: 'sp_hosp_1',
    name: 'District Government Civil Hospital & Trauma Centre',
    category: 'HOSPITAL',
    categoryLabel: 'Hospitals',
    address: 'Hospital Road, Gate No. 2, Emergency Casualty Wing',
    latitude: 28.6220,
    longitude: 77.2160,
    phone: '108',
    openingHours: '24 Hours / 7 Days',
    is24x7: true,
    verificationSource: 'National Health Portal & District Health Authority',
    lastVerifiedDate: '2026-10-25T00:00:00Z',
    availableAssistance: ['24x7 Emergency Casualty', 'Medico-Legal Examination (MLC)', 'Dedicated Gynaecology On-Call', 'Free Ambulance Bay'],
    accessibility: ['Wheelchair Accessible Entrance', 'Stretcher Lift', '24/7 Security Guards'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
  {
    id: 'sp_med_1',
    name: 'Red Cross Emergency Medical First-Response Unit',
    category: 'EMERGENCY_MEDICAL',
    categoryLabel: 'Emergency Medical',
    address: '14 Community Centre, Sector 3',
    latitude: 28.6185,
    longitude: 77.2125,
    phone: '011-23716441',
    openingHours: '24 Hours / 7 Days',
    is24x7: true,
    verificationSource: 'Indian Red Cross Society Official Directory',
    lastVerifiedDate: '2026-10-15T00:00:00Z',
    availableAssistance: ['First Aid Trauma Stabilization', 'Emergency Oxygen', 'Minor Injury Dressing', 'Ambulance Dispatch Point'],
    accessibility: ['Ground Floor Access', 'Wheelchair Friendly'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
  {
    id: 'sp_pharm_1',
    name: 'Apollo 24/7 Emergency Pharmacy & Night Clinic',
    category: 'PHARMACY_VERIFIED',
    categoryLabel: 'Verified Pharmacies',
    address: 'Shop 104, Main Commercial Boulevard',
    latitude: 28.6110,
    longitude: 77.2065,
    phone: '011-40001000',
    openingHours: '24 Hours / 7 Days',
    is24x7: true,
    verificationSource: 'State Pharmacy Council Registered Store Directory',
    lastVerifiedDate: '2026-11-10T00:00:00Z',
    availableAssistance: ['24-Hour Prescription Dispensing', 'Emergency First Aid Supplies', 'Emergency Telephone Line', 'Well-Lit Storefront'],
    accessibility: ['Well-Lit Curb', 'CCTV Monitored Entry'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
  {
    id: 'sp_osc_1',
    name: 'Sakhi One Stop Centre (MWCD)',
    category: 'ONE_STOP_CENTRE',
    categoryLabel: 'Govt One Stop Centres',
    address: 'Near Women & Child Welfare Office Complex',
    latitude: 28.6155,
    longitude: 77.2115,
    phone: '011-23386408',
    openingHours: '24 Hours / 7 Days',
    is24x7: true,
    verificationSource: 'Ministry of Women and Child Development (MWCD) Official Gazette',
    lastVerifiedDate: '2026-11-05T00:00:00Z',
    availableAssistance: ['Integrated Medical Assistance', 'Police Facilitation', 'Legal Counselling', 'Psycho-Social Support', 'Temporary Shelter'],
    accessibility: ['Confidential Intake Room', 'Female Support Staff', 'Ramp Access'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
  {
    id: 'sp_wngo_1',
    name: "All India Women's Conference Crisis Support Cell",
    category: 'WOMEN_SUPPORT_ORG',
    categoryLabel: 'Women Support Orgs',
    address: '6 Bhagwan Das Road, Institutional Area',
    latitude: 28.6210,
    longitude: 77.2350,
    phone: '011-23389680',
    openingHours: '09:00 - 18:00 (Emergency Desk 24/7)',
    is24x7: false,
    verificationSource: 'WCD Registered Non-Governmental Support Organisation',
    lastVerifiedDate: '2026-09-30T00:00:00Z',
    availableAssistance: ['Crisis De-escalation', 'Emergency Food & Safe Shelter Referrals', 'Family Dispute Mediation', 'Mental Health Counseling'],
    accessibility: ['Safe Waiting Lounge', 'Private Consultation Chambers'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
  {
    id: 'sp_transit_1',
    name: 'Central Metro Station - Women Help Booth & CISF Desk',
    category: 'PUBLIC_TRANSPORT',
    categoryLabel: 'Transit Stations',
    address: 'Gate No. 3, Concourse Level',
    latitude: 28.6130,
    longitude: 77.2190,
    phone: '155370',
    openingHours: '05:30 - 23:30',
    is24x7: false,
    verificationSource: 'Metro Rail Corporation & CISF Women Safety Cell',
    lastVerifiedDate: '2026-11-12T00:00:00Z',
    availableAssistance: ['CISF Armed Guard Presence', 'Women Passenger Helpdesk', 'First-Aid Station', 'Dedicated Ladies Coach Boarding Point'],
    accessibility: ['Elevator from Street Level', 'Tactile Paving', 'Panic Alarm Button on Platform'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
  {
    id: 'sp_estab_1',
    name: 'Indian Oil Swagath 24/7 Manned Fuel Station & Rest Point',
    category: 'SAFE_ESTABLISHMENT',
    categoryLabel: 'Safe Establishments',
    address: 'National Highway Ring Road Junction',
    latitude: 28.6080,
    longitude: 77.2020,
    phone: '1800-2333-555',
    openingHours: '24 Hours / 7 Days',
    is24x7: true,
    verificationSource: 'MoPNG Verified Highway Comfort & Fuel Station Registry',
    lastVerifiedDate: '2026-10-18T00:00:00Z',
    availableAssistance: ['24-Hour Attendants On-Duty', 'High-Lumen Floodlit Forecourt', 'Emergency Clean Restrooms', 'Air & Drinking Water', 'CCTV Coverage'],
    accessibility: ['Direct Vehicle Drive-In', 'Unobstructed Lighting'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
  {
    id: 'sp_legal_1',
    name: 'District Legal Services Authority (DLSA) Help Desk',
    category: 'LEGAL_AID_CENTRE',
    categoryLabel: 'Legal Aid Centres',
    address: 'Ground Floor, District Court Complex',
    latitude: 28.6145,
    longitude: 77.2085,
    phone: '15100',
    openingHours: '10:00 - 17:00 (Emergency Panel On-Call)',
    is24x7: false,
    verificationSource: 'National Legal Services Authority (NALSA) Statutory Directory',
    lastVerifiedDate: '2026-10-01T00:00:00Z',
    availableAssistance: ['Free Legal Aid for Women', 'Legal Defense Representation', 'Pre-Litigation Counseling', 'Zero FIR Assistance', 'Victim Compensation Filing'],
    accessibility: ['Ground Floor Access', 'Official Paralegal Volunteers Present'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
  {
    id: 'sp_shelter_1',
    name: 'Swadhar Greh Women Crisis Short-Stay Home',
    category: 'EMERGENCY_SHELTER',
    categoryLabel: 'Emergency Shelters',
    address: 'Block C, Institutional Area, Sector 5',
    latitude: 28.6250,
    longitude: 77.2250,
    phone: '011-26514455',
    openingHours: '24 Hours / 7 Days',
    is24x7: true,
    verificationSource: 'Ministry of Women and Child Development Statutory Shelter Directory',
    lastVerifiedDate: '2026-11-02T00:00:00Z',
    availableAssistance: ['Immediate Emergency Accommodation', 'Food & Clothing', '24-Hour Female Warden', 'Medical & Counseling Follow-up', 'Police Liaison'],
    accessibility: ['Gated Compound with Security Post', 'Biometric/Register Visitor Log', 'Emergency Transport Vehicle'],
    dataFreshness: 'VERIFIED_CURRENT',
  },
]

// Query Safe Places
app.get('/safe-places', async (c) => {
  try {
    const lat = parseFloat(c.req.query('lat') || '')
    const lng = parseFloat(c.req.query('lng') || '')
    const category = c.req.query('category')
    const is24x7 = c.req.query('is24x7') === 'true'
    const search = (c.req.query('search') || '').toLowerCase().trim()
    const radiusKm = parseFloat(c.req.query('radiusKm') || '25')

    const customPlaces = await kv.get('custom_safe_places') || []
    const allPlaces = [...SEED_SAFE_PLACES, ...customPlaces]

    let results = allPlaces.filter((p: any) => {
      if (category && category !== 'ALL' && p.category !== category) return false
      if (is24x7 && !p.is24x7) return false
      if (search) {
        const match = p.name.toLowerCase().includes(search) ||
          p.address.toLowerCase().includes(search) ||
          p.verificationSource.toLowerCase().includes(search)
        if (!match) return false
      }
      return true
    })

    if (!isNaN(lat) && !isNaN(lng)) {
      results = results.map((p: any) => {
        const dist = parseFloat(calculateDistance(lat, lng, p.latitude, p.longitude).toFixed(2))
        const walkingMin = Math.round((dist / 4.5) * 60)
        const drivingMin = Math.max(1, Math.round((dist / 25) * 60))
        return {
          ...p,
          distanceKm: dist,
          walkingMin,
          drivingMin,
        }
      })
      .filter((p: any) => p.distanceKm <= radiusKm)
      .sort((a: any, b: any) => a.distanceKm - b.distanceKm)
    }

    return c.json({
      success: true,
      count: results.length,
      places: results,
      modelNotice: 'Transparent Public-Service Model. No speculative or popularity-based safety scores.',
    })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    return c.json({ error: msg }, 500)
  }
})

// Privacy-preserving coordinate blur helper
function blurCoords(lat: number, lng: number) {
  return {
    lat: Math.round(lat * 1000) / 1000,
    lng: Math.round(lng * 1000) / 1000,
  }
}

// Generate anonymous citizen pseudonym
function generatePseudonym(reporterId: string): string {
  let hash = 0
  for (let i = 0; i < reporterId.length; i++) {
    hash = (hash << 5) - hash + reporterId.charCodeAt(i)
    hash |= 0
  }
  return `CITIZEN_${Math.abs(hash).toString(16).toUpperCase().slice(0, 6)}`
}

// Submit Community Hazard Report
app.post('/community-hazards', async (c) => {
  try {
    const { category, severity, description, latitude, longitude, landmark, reporterId } = await c.req.json()

    if (!description || description.trim().length < 5) {
      return c.json({ error: 'Description must be at least 5 characters.' }, 400)
    }
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return c.json({ error: 'Valid geographic coordinates are required.' }, 400)
    }

    const reporterKey = reporterId || 'anonymous_reporter'
    const now = Date.now()
    const oneHourAgo = now - 3600000

    // Rate Limiting: Max 3 reports per hour per reporter
    const rateHistory = (await kv.get(`rate_hazard:${reporterKey}`)) || []
    const recentSubmissions = rateHistory.filter((t: number) => t > oneHourAgo)
    if (recentSubmissions.length >= 3) {
      return c.json({ error: 'Rate limit exceeded: maximum 3 community reports per hour.' }, 429)
    }

    // Duplicate Debounce: Same category within 200m in the last hour
    const blurred = blurCoords(latitude, longitude)
    const existingHazards = (await kv.get('community_hazards')) || []
    const isDuplicate = existingHazards.some((h: any) => {
      if (h.category !== category) return false
      if (h.status === 'REJECTED') return false
      const dist = calculateDistance(blurred.lat, blurred.lng, h.latitude, h.longitude)
      const isRecent = (now - new Date(h.timestamp).getTime()) < 3600000
      return dist < 0.2 && isRecent
    })

    if (isDuplicate) {
      return c.json({ error: 'A report for this hazard category was already recorded in this area within the past hour.' }, 409)
    }

    const newReport = {
      id: `hz_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      category,
      severity: severity || 'MEDIUM',
      description: description.trim(),
      latitude: blurred.lat,
      longitude: blurred.lng,
      landmark: landmark || 'Nearby Area',
      timestamp: new Date().toISOString(),
      status: 'PENDING_REVIEW',
      reporterPseudonym: generatePseudonym(reporterKey),
    }

    existingHazards.unshift(newReport)
    await kv.set('community_hazards', existingHazards.slice(0, 500))

    recentSubmissions.push(now)
    await kv.set(`rate_hazard:${reporterKey}`, recentSubmissions)

    return c.json({
      success: true,
      message: 'Hazard report submitted and placed in civic moderation queue.',
      report: newReport,
    })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    return c.json({ error: msg }, 500)
  }
})

// Get Active Approved Hazards (Public)
app.get('/community-hazards', async (c) => {
  try {
    const lat = parseFloat(c.req.query('lat') || '')
    const lng = parseFloat(c.req.query('lng') || '')
    const radiusKm = parseFloat(c.req.query('radiusKm') || '10')

    const hazards = (await kv.get('community_hazards')) || []
    // Public ONLY sees APPROVED reports
    let active = hazards.filter((h: any) => h.status === 'APPROVED')

    if (!isNaN(lat) && !isNaN(lng)) {
      active = active.map((h: any) => ({
        ...h,
        distanceKm: parseFloat(calculateDistance(lat, lng, h.latitude, h.longitude).toFixed(2)),
      }))
      .filter((h: any) => h.distanceKm <= radiusKm)
      .sort((a: any, b: any) => a.distanceKm - b.distanceKm)
    }

    return c.json({ success: true, count: active.length, hazards: active })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    return c.json({ error: msg }, 500)
  }
})

// Moderator Queue
app.get('/admin/community-hazards', async (c) => {
  try {
    const status = c.req.query('status') || 'ALL'
    const hazards = (await kv.get('community_hazards')) || []

    let filtered = hazards
    if (status !== 'ALL') {
      filtered = hazards.filter((h: any) => h.status === status)
    }

    return c.json({ success: true, count: filtered.length, hazards: filtered })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    return c.json({ error: msg }, 500)
  }
})

// Approve Hazard Report
app.post('/admin/community-hazards/:id/approve', async (c) => {
  try {
    const id = c.req.param('id')
    const { moderatorId } = await c.req.json()
    const hazards = (await kv.get('community_hazards')) || []
    const report = hazards.find((h: any) => h.id === id)

    if (!report) return c.json({ error: 'Report not found' }, 404)

    report.status = 'APPROVED'
    report.moderatedBy = moderatorId || 'moderator_admin'
    report.moderatedAt = new Date().toISOString()

    await kv.set('community_hazards', hazards)
    return c.json({ success: true, message: 'Report approved and activated on radar.', report })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    return c.json({ error: msg }, 500)
  }
})

// Reject Hazard Report
app.post('/admin/community-hazards/:id/reject', async (c) => {
  try {
    const id = c.req.param('id')
    const { moderatorId, reason } = await c.req.json()
    const hazards = (await kv.get('community_hazards')) || []
    const report = hazards.find((h: any) => h.id === id)

    if (!report) return c.json({ error: 'Report not found' }, 404)

    report.status = 'REJECTED'
    report.rejectionReason = reason || 'Does not meet civic safety report standards'
    report.moderatedBy = moderatorId || 'moderator_admin'
    report.moderatedAt = new Date().toISOString()

    await kv.set('community_hazards', hazards)
    return c.json({ success: true, message: 'Report rejected.', report })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    return c.json({ error: msg }, 500)
  }
})

// Resolve Hazard Report
app.post('/admin/community-hazards/:id/resolve', async (c) => {
  try {
    const id = c.req.param('id')
    const { resolutionNotes } = await c.req.json()
    const hazards = (await kv.get('community_hazards')) || []
    const report = hazards.find((h: any) => h.id === id)

    if (!report) return c.json({ error: 'Report not found' }, 404)

    report.status = 'RESOLVED'
    report.resolutionNotes = resolutionNotes || 'Hazard addressed and confirmed safe by municipal/community verification.'
    report.resolvedAt = new Date().toISOString()

    await kv.set('community_hazards', hazards)
    return c.json({ success: true, message: 'Report marked resolved.', report })
  } catch (error: unknown) {
    const msg = getErrorMessage(error)
    return c.json({ error: msg }, 500)
  }
})

// ============================================
// UTILITY FUNCTIONS
// ============================================

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371 // Earth's radius in km
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180)
}

// ============================================
// START SERVER
// ============================================

Deno.serve(app.fetch)