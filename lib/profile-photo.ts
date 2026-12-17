import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/useAuthStore';

/*
 * The photo a partner sends with their verification is a picture of their own face, so it becomes their profile
 * picture as well (owner, 2026-12-17): nobody should have to upload the same face twice.
 *
 * Only an account with no picture yet is filled, so one the person chose themselves is never replaced, and the
 * verification's own copy stays private: this uploads a second, public copy of the same file.
 */
export async function setProfilePhotoIfNone(file: File) {
  const { user, setUser } = useAuthStore.getState();
  if (!user || user.profilePhoto) return;
  const url = await authService.uploadProfilePhoto(file);
  setUser(await authService.completeProfile({ profilePhoto: url }));
}
