import React, { useState } from 'react';
import { UserProfile as ProfileType } from '../types';
import { User, Mail, Tag, BrainCircuit, Heart, Check, Save, Plus, X } from 'lucide-react';

interface UserProfileProps {
  profile: ProfileType;
  onUpdateProfile: (updated: ProfileType) => void;
}

export default function UserProfile({ profile, onUpdateProfile }: UserProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [title, setTitle] = useState(profile.title);
  const [bio, setBio] = useState(profile.bio);
  const [skills, setSkills] = useState<string[]>(profile.skills);
  const [newSkill, setNewSkill] = useState('');

  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      name,
      email,
      title,
      bio,
      skills
    });
    setIsEditing(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSkill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills([...skills, trimmed]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setSkills(skills.filter(s => s !== skill));
  };

  return (
    <div id="user-profile-workspace" className="max-w-3xl mx-auto space-y-6">
      
      {/* Save Toast feedback */}
      {saveSuccess && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-slate-900 text-slate-100 px-4 py-3 rounded-xl border border-slate-800 shadow-xl animate-in fade-in duration-200">
          <Check className="h-5 w-5 text-emerald-400" />
          <span className="text-xs font-semibold">Profile details updated successfully!</span>
        </div>
      )}

      {/* Main card */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="h-32 bg-gradient-to-r from-emerald-600 to-teal-700 relative">
          <div className="absolute -bottom-10 left-6 sm:left-10 h-20 w-20 sm:h-24 sm:w-24 rounded-2xl bg-white border-4 border-white shadow-md flex items-center justify-center text-4xl text-slate-700">
            👤
          </div>
        </div>

        <div className="pt-14 p-6 sm:p-10 space-y-6">
          {!isEditing ? (
            /* View Mode */
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">{profile.name}</h2>
                  <p className="text-sm font-semibold text-emerald-600 mt-1">{profile.title}</p>
                  <p className="flex items-center gap-1.5 text-xs text-slate-400 mt-2">
                    <Mail className="h-3.5 w-3.5" />
                    {profile.email}
                  </p>
                </div>
                
                <button
                  id="btn-edit-profile"
                  onClick={() => {
                    setName(profile.name);
                    setEmail(profile.email);
                    setTitle(profile.title);
                    setBio(profile.bio);
                    setSkills(profile.skills);
                    setIsEditing(true);
                  }}
                  className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 hover:bg-slate-200 rounded-xl transition-all shadow-xs cursor-pointer"
                >
                  Edit Profile
                </button>
              </div>

              <div className="border-t border-slate-100 pt-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 font-mono">Personal Summary</h3>
                <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-100">
                  {profile.bio || "Write a brief elevator pitch about your remote background and professional experiences."}
                </p>
              </div>

              <div className="border-t border-slate-100 pt-6">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 font-mono flex items-center gap-1.5">
                  <BrainCircuit className="h-4 w-4 text-emerald-600" />
                  Skills & Expertise
                </h3>
                {profile.skills.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No skills added yet. Click Edit Profile to add skills.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {profile.skills.map((skill, index) => (
                      <span 
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100/50"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Edit Mode Form */
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Full Name</label>
                  <input
                    id="input-profile-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Email Address</label>
                  <input
                    id="input-profile-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Professional Headline</label>
                <input
                  id="input-profile-title"
                  type="text"
                  required
                  value={title}
                  placeholder="e.g. Remote UX Designer | 4 Years Experience"
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full text-sm px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">About Me / Bio</label>
                <textarea
                  id="input-profile-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                  placeholder="Describe your background, skills, and why you are looking for remote work..."
                  className="w-full text-sm px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 bg-slate-50 h-28 resize-none"
                />
              </div>

              {/* Skills Editor Tag Field */}
              <div className="border-t border-slate-100 pt-6">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Skills & Competencies</label>
                <div className="flex gap-2 mb-3">
                  <input
                    id="input-profile-add-skill"
                    type="text"
                    placeholder="e.g. React, Bookkeeping, Customer Success"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    className="flex-1 text-sm px-4 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500/20 bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 min-h-[40px] p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/50">
                  {skills.length === 0 ? (
                    <span className="text-xs text-slate-400 italic">No skills listed yet. Add some above.</span>
                  ) : (
                    skills.map((skill, index) => (
                      <span 
                        key={index}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill)}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Form buttons */}
              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-3 text-sm font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  id="btn-save-profile"
                  type="submit"
                  className="flex-1 py-3 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Save className="h-4 w-4" />
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

    </div>
  );
}
