import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle } from '@capacitor/haptics'

export async function successHaptic() {
  if (Capacitor.isNativePlatform() && Haptics) {
    await Haptics.impact({ style: ImpactStyle.Light })
  } else if (window.navigator.vibrate) {
    window.navigator.vibrate(50)
  }
}
