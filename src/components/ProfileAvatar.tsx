import type { Profile } from '../app-types';
export default function ProfileAvatar({ profile }: {
    profile: Profile;
}) { const initials = profile.name.split(' ').map(word => word[0]).slice(0, 2).join(''); return <div className="avatar profile-avatar">{profile.photo ? <img src={profile.photo} alt={`Foto de ${profile.name}`}/> : initials}</div>; }
