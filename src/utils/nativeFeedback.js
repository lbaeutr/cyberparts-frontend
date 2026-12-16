import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

import { isNativePlatform } from "./platform";

export async function hapticTap() {
  if (!isNativePlatform()) return false;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
    return true;
  } catch {
    return false;
  }
}

export async function hapticSuccess() {
  if (!isNativePlatform()) return false;
  try {
    await Haptics.notification({ type: NotificationType.Success });
    return true;
  } catch {
    return false;
  }
}
