import type { Me } from './session'
export const profileValues = (me: Me) => ({
  first_name: me.first_name, last_name: me.last_name, username: me.username, discoverable: me.discoverable, avatar_path: me.avatar_path, birthday: me.settings.birthday, share_birthday: me.settings.birthday_visibility === 'friends',
  share_birth_year: me.settings.share_birth_year, country: me.settings.country, share_country: me.settings.share_country, timezone: me.settings.timezone, language: me.settings.language })
