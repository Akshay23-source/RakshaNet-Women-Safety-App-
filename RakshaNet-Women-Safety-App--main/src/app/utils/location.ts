import type { Location } from './types'

export const requestLocationPermission = async (): Promise<boolean> => {
  if (!navigator.geolocation) {
    return false
  }

  // Check if Permissions API is available
  if ('permissions' in navigator) {
    try {
      const permissionStatus = await navigator.permissions.query({ name: 'geolocation' as PermissionName })
      
      if (permissionStatus.state === 'granted') {
        return true
      } else if (permissionStatus.state === 'prompt') {
        return true
      } else {
        return false
      }
    } catch (error) {
      return true
    }
  }
  
  return true
}

export const getGeolocationErrorMessage = (error: GeolocationPositionError): string => {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Location permission denied. Please enable location access in your browser.'
    case error.POSITION_UNAVAILABLE:
      return 'Location information is unavailable. Please check device GPS.'
    case error.TIMEOUT:
      return 'Location request timed out. Please check signal and retry.'
    default:
      return `Geolocation error: ${error.message}`
  }
}

/**
 * Get device location using HTML5 Geolocation.
 * 
 * PRODUCTION GUARANTEE:
 * - Strictly requires genuine device GPS coordinates.
 * - Never fabricates or defaults to mock Bangalore coordinates.
 * - If unavailable, flags isUnavailable: true with accurate error details.
 */
export const getCurrentLocation = (): Promise<Location> => {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.warn('📍 Geolocation not supported by browser.')
      resolve({
        lat: 0,
        lng: 0,
        isUnavailable: true,
        error: 'Geolocation is not supported by your browser.',
        timestamp: new Date().toISOString()
      })
      return
    }
    
    const timeoutId = setTimeout(() => {
      console.warn('📍 Location request timed out.')
      resolve({
        lat: 0,
        lng: 0,
        isUnavailable: true,
        error: 'Location request timed out. Device GPS signal pending.',
        timestamp: new Date().toISOString()
      })
    }, 10000)
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timeoutId)
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed || undefined,
          heading: position.coords.heading || undefined,
          timestamp: new Date(position.timestamp).toISOString(),
          isUnavailable: false
        })
      },
      (error) => {
        clearTimeout(timeoutId)
        console.warn('📍 Geolocation error:', error.message)
        resolve({
          lat: 0,
          lng: 0,
          isUnavailable: true,
          error: getGeolocationErrorMessage(error),
          timestamp: new Date().toISOString()
        })
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000
      }
    )
  })
}

export const watchLocation = (callback: (location: Location) => void): number => {
  if (!navigator.geolocation) {
    return -1
  }
  
  try {
    return navigator.geolocation.watchPosition(
      (position) => {
        callback({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed || undefined,
          heading: position.coords.heading || undefined,
          timestamp: new Date(position.timestamp).toISOString(),
          isUnavailable: false
        })
      },
      (error) => {
        callback({
          lat: 0,
          lng: 0,
          isUnavailable: true,
          error: getGeolocationErrorMessage(error),
          timestamp: new Date().toISOString()
        })
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000
      }
    )
  } catch (error) {
    return -1
  }
}

export const clearLocationWatch = (watchId: number) => {
  if (watchId >= 0) {
    navigator.geolocation.clearWatch(watchId)
  }
}

export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371 // Earth radius in km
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
