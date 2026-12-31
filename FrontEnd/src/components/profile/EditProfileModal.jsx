import React, { useState, useEffect, useRef } from "react";
import PropTypes from "prop-types";
import {
  X,
  User,
  Upload,
  GraduationCap,
  Link as LinkIcon,
  Tag,
  Image,
  Check,
  Loader2,
  AlertCircle,
  Plus,
  Lock,
} from "lucide-react";
import axiosClient from "../../utils/axiosClient";
import { SURFACE, DIVIDER, MUTED, FIELD, FOCUS, ICON_BTN } from "./ui";

const styles = `
@keyframes epm-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes epm-pop  { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: none; } }
.epm-fade { animation: epm-fade .15s ease-out both; }
.epm-pop  { animation: epm-pop .2s ease-out both; }
@media (prefers-reduced-motion: reduce) { .epm-fade, .epm-pop { animation: none; } }
`;

const TABS = [
  { id: "basic", label: "Basic info", icon: User },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "links", label: "Links & skills", icon: LinkIcon },
  { id: "media", label: "Media", icon: Image },
];

const INPUT = `w-full h-10 px-3 rounded-lg ${FIELD} text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500`;
const SECONDARY_BTN = `inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-zinc-200 ring-1 ring-slate-200 dark:ring-white/[0.1] hover:bg-slate-50 dark:hover:bg-white/[0.05] active:scale-[0.97] transition cursor-pointer ${FOCUS}`;

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-zinc-300">
        {label}
        {hint}
      </span>
      {children}
    </label>
  );
}

export default function EditProfileModal({ isOpen, onClose, userData, onProfileUpdated }) {
  const [activeTab, setActiveTab] = useState("basic");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const avatarInputRef = useRef(null);
  const bannerInputRef = useRef(null);

  // Form fields initialized with userData
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    username: "",
    bio: "",
    location: "",
    githubUrl: "",
    websiteUrl: "",
    education: { institution: "", degree: "", fieldOfStudy: "", startYear: "", endYear: "" },
    customTags: [],
  });

  const [avatarPreview, setAvatarPreview] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [newTagInput, setNewTagInput] = useState("");

  // Sync formData whenever modal opens or userData changes
  useEffect(() => {
    if (userData && isOpen) {
      setFormData({
        firstName: userData.firstName || "",
        lastName: userData.lastName || "",
        username: userData.username || "",
        bio: userData.bio || "",
        location: userData.location || "",
        githubUrl: userData.githubUrl || "",
        websiteUrl: userData.websiteUrl || "",
        education: {
          institution: userData.education?.institution || "",
          degree: userData.education?.degree || "",
          fieldOfStudy: userData.education?.fieldOfStudy || "",
          startYear: userData.education?.startYear || "",
          endYear: userData.education?.endYear || "",
        },
        customTags: Array.isArray(userData.customTags) ? [...userData.customTags] : [],
      });
      setAvatarPreview(userData.avatar || "");
      setBannerPreview(userData.banner || "");
      setAvatarFile(null);
      setBannerFile(null);
      setError("");
      setSuccessMessage("");
    }
  }, [userData, isOpen]);

  // Close with Esc
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => e.key === "Escape" && !saving && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEducationChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, education: { ...prev.education, [name]: value } }));
  };

  const handleAddTag = (e) => {
    if (e) e.preventDefault();
    const trimmed = newTagInput.trim();
    if (!trimmed) return;
    if (formData.customTags.includes(trimmed)) {
      setNewTagInput("");
      return;
    }
    if (formData.customTags.length >= 12) {
      setError("Maximum 12 tags allowed.");
      return;
    }
    setFormData((prev) => ({ ...prev, customTags: [...prev.customTags, trimmed] }));
    setNewTagInput("");
    setError("");
  };

  const handleRemoveTag = (tagToRemove) => {
    setFormData((prev) => ({ ...prev, customTags: prev.customTags.filter((t) => t !== tagToRemove) }));
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Avatar must be an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Avatar file size must be less than 5MB.");
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setError("");
  };

  const handleBannerChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Banner must be an image file.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Banner file size must be less than 8MB.");
      return;
    }
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      let updatedAvatarUrl = userData?.avatar;
      let updatedBannerUrl = userData?.banner;

      // 1. Upload Avatar if selected
      if (avatarFile) {
        const avatarFormData = new FormData();
        avatarFormData.append("avatar", avatarFile);
        const { data: avatarRes } = await axiosClient.post("/user/profile/avatar", avatarFormData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        updatedAvatarUrl = avatarRes.avatarUrl;
      }

      // 2. Upload Banner if selected
      if (bannerFile) {
        const bannerFormData = new FormData();
        bannerFormData.append("banner", bannerFile);
        const { data: bannerRes } = await axiosClient.post("/user/profile/banner", bannerFormData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        updatedBannerUrl = bannerRes.bannerUrl;
      }

      // 3. Update Profile fields (NOTE: username is excluded to preserve unique username)
      const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        bio: formData.bio,
        location: formData.location,
        githubUrl: formData.githubUrl,
        websiteUrl: formData.websiteUrl,
        education: formData.education,
        customTags: formData.customTags,
      };

      const { data: profileRes } = await axiosClient.patch("/user/profile", payload);

      const mergedUser = { ...profileRes.user, avatar: updatedAvatarUrl, banner: updatedBannerUrl };

      setSuccessMessage("Profile updated successfully!");
      if (onProfileUpdated) onProfileUpdated(mergedUser);

      setTimeout(() => {
        onClose();
      }, 600);
    } catch (err) {
      console.error("Profile update error:", err);
      setError(err.response?.data?.message || err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="epm-fade fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <style>{styles}</style>

      <div
        className={`epm-pop ${SURFACE} w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-slate-800 dark:text-zinc-200`}
        role="dialog"
        aria-modal="true"
        aria-label="Edit profile"
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-5 border-b ${DIVIDER}`}>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-zinc-50">Edit profile</h2>
            <p className={`text-sm ${MUTED}`}>Update your personal details, education, and links</p>
          </div>
          <button type="button" onClick={onClose} className={ICON_BTN} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className={`flex gap-1 px-4 border-b ${DIVIDER} overflow-x-auto`} role="tablist">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors cursor-pointer ${FOCUS} ${
                  active
                    ? "border-emerald-500 text-slate-900 dark:text-white"
                    : "border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200"
                }`}
              >
                <Icon size={15} />
                {label}
              </button>
            );
          })}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {error && (
              <div className="flex items-center gap-2.5 rounded-lg bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/20">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {successMessage && (
              <div className="flex items-center gap-2.5 rounded-lg bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/20">
                <Check size={16} className="shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Tab 1: Basic info */}
            {activeTab === "basic" && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="First name">
                    <input type="text" name="firstName" value={formData.firstName} onChange={handleInputChange} required className={INPUT} />
                  </Field>
                  <Field label="Last name">
                    <input type="text" name="lastName" value={formData.lastName} onChange={handleInputChange} className={INPUT} />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field
                    label="Username"
                    hint={
                      <span className={`flex items-center gap-1 text-xs font-normal ${MUTED}`}>
                        <Lock size={12} /> Cannot be changed
                      </span>
                    }
                  >
                    <input
                      type="text"
                      name="username"
                      value={formData.username ? `@${formData.username}` : "@user"}
                      disabled
                      readOnly
                      className="w-full h-10 px-3 rounded-lg bg-slate-100 dark:bg-white/[0.03] text-sm font-mono text-slate-400 dark:text-zinc-500 cursor-not-allowed select-none"
                    />
                  </Field>
                  <Field label="Location">
                    <input
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      placeholder="e.g. India, San Francisco"
                      className={INPUT}
                    />
                  </Field>
                </div>

                <Field label="Bio">
                  <textarea
                    name="bio"
                    value={formData.bio}
                    onChange={handleInputChange}
                    rows="3"
                    placeholder="Write a brief bio about yourself..."
                    className={`w-full px-3 py-2.5 rounded-lg ${FIELD} text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 resize-none`}
                  />
                </Field>
              </div>
            )}

            {/* Tab 2: Education */}
            {activeTab === "education" && (
              <div className="space-y-5">
                <Field label="Institution / university">
                  <input
                    type="text"
                    name="institution"
                    value={formData.education.institution}
                    onChange={handleEducationChange}
                    placeholder="e.g. Stanford University"
                    className={INPUT}
                  />
                </Field>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Degree">
                    <input
                      type="text"
                      name="degree"
                      value={formData.education.degree}
                      onChange={handleEducationChange}
                      placeholder="e.g. B.Tech, B.S., M.S."
                      className={INPUT}
                    />
                  </Field>
                  <Field label="Field of study">
                    <input
                      type="text"
                      name="fieldOfStudy"
                      value={formData.education.fieldOfStudy}
                      onChange={handleEducationChange}
                      placeholder="e.g. Computer Science"
                      className={INPUT}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Start year">
                    <input
                      type="text"
                      name="startYear"
                      value={formData.education.startYear}
                      onChange={handleEducationChange}
                      placeholder="e.g. 2023"
                      className={INPUT}
                    />
                  </Field>
                  <Field label="End year (or expected)">
                    <input
                      type="text"
                      name="endYear"
                      value={formData.education.endYear}
                      onChange={handleEducationChange}
                      placeholder="e.g. 2027"
                      className={INPUT}
                    />
                  </Field>
                </div>
              </div>
            )}

            {/* Tab 3: Links & skills */}
            {activeTab === "links" && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="GitHub profile URL">
                    <input
                      type="url"
                      name="githubUrl"
                      value={formData.githubUrl}
                      onChange={handleInputChange}
                      placeholder="https://github.com/username"
                      className={INPUT}
                    />
                  </Field>
                  <Field label="Portfolio / website URL">
                    <input
                      type="url"
                      name="websiteUrl"
                      value={formData.websiteUrl}
                      onChange={handleInputChange}
                      placeholder="https://yourportfolio.dev"
                      className={INPUT}
                    />
                  </Field>
                </div>

                <div>
                  <p className="mb-1.5 text-sm font-medium text-slate-700 dark:text-zinc-300">Skills &amp; topics</p>

                  <div className="flex min-h-12 flex-wrap items-center gap-2 mb-3">
                    {formData.customTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 dark:bg-white/[0.07] px-2.5 py-1 text-sm font-medium text-slate-700 dark:text-zinc-200"
                      >
                        <Tag size={12} className="text-emerald-600 dark:text-emerald-400" />
                        {tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          className="ml-0.5 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                          aria-label={`Remove ${tag}`}
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                    {formData.customTags.length === 0 && (
                      <span className={`text-sm ${MUTED}`}>No skills added yet.</span>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      placeholder="Type a skill (e.g. React, C++, Docker) and press Add"
                      aria-label="New skill"
                      className={`flex-1 ${INPUT}`}
                    />
                    <button type="button" onClick={handleAddTag} className={`${SECONDARY_BTN} h-10`}>
                      <Plus size={15} />
                      Add
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Media */}
            {activeTab === "media" && (
              <div className="space-y-7">
                {/* Avatar */}
                <div>
                  <p className="mb-2 text-sm font-medium text-slate-700 dark:text-zinc-300">Avatar picture</p>
                  <div className="flex items-center gap-4">
                    <div className="size-16 shrink-0 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06] ring-2 ring-emerald-500/50">
                      {avatarPreview ? (
                        <img src={avatarPreview} alt="Avatar preview" className="size-full object-cover" />
                      ) : (
                        <div className="size-full flex items-center justify-center text-slate-400 dark:text-zinc-500">
                          <User size={28} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                      <button type="button" onClick={() => avatarInputRef.current?.click()} className={SECONDARY_BTN}>
                        <Upload size={15} className="text-emerald-600 dark:text-emerald-400" />
                        Choose avatar
                      </button>
                      <p className={`mt-1.5 text-xs ${MUTED}`}>Square image recommended. Max 5MB (PNG, JPG, WebP).</p>
                    </div>
                  </div>
                </div>

                {/* Banner */}
                <div>
                  <p className="mb-2 text-sm font-medium text-slate-700 dark:text-zinc-300">Profile banner</p>
                  <div className="relative mb-3 h-28 w-full overflow-hidden rounded-xl bg-slate-100 dark:bg-white/[0.05]">
                    {bannerPreview ? (
                      <img src={bannerPreview} alt="Banner preview" className="size-full object-cover" />
                    ) : (
                      <div className={`size-full flex flex-col items-center justify-center gap-1 ${MUTED}`}>
                        <Image size={26} />
                        <span className="text-xs">No custom banner set</span>
                      </div>
                    )}
                  </div>
                  <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={handleBannerChange} />
                  <button type="button" onClick={() => bannerInputRef.current?.click()} className={SECONDARY_BTN}>
                    <Upload size={15} className="text-emerald-600 dark:text-emerald-400" />
                    Choose banner image
                  </button>
                  <p className={`mt-1.5 text-xs ${MUTED}`}>Landscape ratio (e.g. 1920x350) recommended. Max 8MB.</p>
                </div>
              </div>
            )}
          </div>

          {/* Footer: stays pinned while the form scrolls */}
          <div className={`flex items-center justify-end gap-3 px-6 py-4 border-t ${DIVIDER}`}>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className={`${SECONDARY_BTN} disabled:opacity-50`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-700 active:scale-[0.97] transition disabled:opacity-50 cursor-pointer ${FOCUS}`}
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check size={15} />
                  Save changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

EditProfileModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  userData: PropTypes.object,
  onProfileUpdated: PropTypes.func,
};