import { Capacitor } from '@capacitor/core'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'

export async function capturePhoto(): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const result = await Camera.getPhoto({
      resultType: CameraResultType.Base64,
      quality: 70,
      source: CameraSource.Camera,
    })
    return `data:image/jpeg;base64,${result.base64String}`
  }

  return captureViaFilePicker()
}

function captureViaFilePicker(): Promise<string> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) {
        reject(new Error('Aucune image sélectionnée'))
        return
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        if (typeof reader.result === 'string') resolve(reader.result)
        else reject(new Error('Impossible de lire le fichier'))
      }
      reader.onerror = () => reject(reader.error ?? new Error('Erreur de lecture fichier'))
      reader.readAsDataURL(file)
    }
    input.click()
  })
}
