// Tiny status board for test builds: what version is running and whether key pieces came up.
export const BUILD = __BUILD__;
export const status: { avatar: string } = { avatar: 'waiting' };
export const setAvatarStatus = (s: string) => { status.avatar = s; };
