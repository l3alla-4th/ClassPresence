import { storage } from '@/lib/storage'

const CREDENTIAL_PREFIX = 'fingerprint-credential'

const encoder = new TextEncoder()

const isSecure = () =>
  typeof window !== 'undefined' &&
  (window.isSecureContext || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

function base64ToBuffer(value: string): ArrayBuffer {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes.buffer
}

function generateChallenge(length = 32): ArrayBuffer {
  const challenge = new Uint8Array(length)
  crypto.getRandomValues(challenge)
  return challenge.buffer
}

function getUserBuffer(userId: string): ArrayBuffer {
  const buffer = new Uint8Array(32)
  const encoded = encoder.encode(userId)
  buffer.set(encoded.slice(0, 32))
  return buffer.buffer
}

function assertSupport() {
  if (typeof window === 'undefined') throw new Error('Biométrie non disponible côté serveur')
  if (!isSecure()) throw new Error('Activez HTTPS ou utilisez localhost pour la biométrie')
  if (!window.PublicKeyCredential || !navigator.credentials) {
    throw new Error('Ce navigateur ne supporte pas encore WebAuthn / biométrie')
  }
}

export async function ensureFingerprintEnrollment(userId: string) {
  assertSupport()
  const storageKey = `${CREDENTIAL_PREFIX}-${userId}`
  const existingCredential = await storage.get<string | null>(storageKey, null)

  if (!existingCredential) {
    const publicKey: PublicKeyCredentialCreationOptions = {
      challenge: generateChallenge(),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
      rp: {
        id: window.location.hostname,
        name: 'ClassPresence',
      },
      user: {
        id: getUserBuffer(userId),
        name: `${userId}@classpresence.local`,
        displayName: userId,
      },
      timeout: 60000,
      attestation: 'none',
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
    }

    const credential = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential | null
    if (!credential) throw new Error('Création biométrique annulée')
    await storage.set(storageKey, bufferToBase64(credential.rawId))
    return { enrolled: true, mode: 'register' as const }
  }

  const request: PublicKeyCredentialRequestOptions = {
    challenge: generateChallenge(),
    timeout: 60000,
    userVerification: 'required',
    allowCredentials: [
      {
        id: base64ToBuffer(existingCredential),
        type: 'public-key',
      },
    ],
  }

  const assertion = (await navigator.credentials.get({ publicKey: request })) as PublicKeyCredential | null
  if (!assertion) throw new Error('Authentification biométrique annulée')
  return { enrolled: true, mode: 'verify' as const }
}

export async function canUseFingerprint(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.PublicKeyCredential) return false
  if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== 'function') return false
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  } catch {
    return false
  }
}
