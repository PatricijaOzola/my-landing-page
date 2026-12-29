import { SITE } from './site'
/** The readable address if someone chose to be found; otherwise their private invite link. */
export const postboxLink = (me: { username: string; discoverable: boolean; settings: { invite_code: string } }) => (me.discoverable ? `${SITE.url}/p/${me.username}` : `${SITE.url}/i/${me.settings.invite_code}`)
