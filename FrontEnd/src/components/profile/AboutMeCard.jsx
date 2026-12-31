import React from "react";
import PropTypes from "prop-types";
import { Mail, Calendar, MapPin, Github, Globe, Edit3, User } from "lucide-react";
import { SURFACE, DIVIDER, MUTED, SECTION_TITLE, ICON_BTN } from "./ui";
import { CardBackdrop } from "../ui/CardBackdrop";

export default function AboutMeCard({ user = {}, userData, onOpenEditModal, onEditProfile }) {
  const currentUser = userData || user || {};
  const handleOpenEdit = onOpenEditModal || onEditProfile;

  const bio = currentUser.bio || "No bio added yet.";
  const joinedDate = currentUser.createdAt
    ? new Date(currentUser.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : "Recently joined";

  const location = currentUser.location || "";
  const github = currentUser.githubUrl || "";
  const website = currentUser.websiteUrl || "";
  const tags = Array.isArray(currentUser.customTags) ? currentUser.customTags : [];

  const row = "flex items-center gap-3 text-sm text-slate-600 dark:text-zinc-300";
  const icon = "shrink-0 text-slate-400 dark:text-zinc-500";
  const link = "truncate hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors";

  return (
    <section className={`${SURFACE} relative overflow-hidden p-6`}>
      <CardBackdrop variant={1} />
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <User size={18} className="text-emerald-600 dark:text-emerald-400" />
          <h2 className={SECTION_TITLE}>About me</h2>
        </div>
        {handleOpenEdit && (
          <button type="button" onClick={handleOpenEdit} className={ICON_BTN} title="Edit about me" aria-label="Edit about me">
            <Edit3 size={15} />
          </button>
        )}
      </div>

      <p className={`mt-3 text-sm leading-relaxed ${MUTED}`}>{bio}</p>

      <div className="mt-5 space-y-3">
        {currentUser.emailId && (
          <div className={row}>
            <Mail size={15} className={icon} />
            <span className="truncate">{currentUser.emailId}</span>
          </div>
        )}

        <div className={row}>
          <Calendar size={15} className={icon} />
          <span>Joined {joinedDate}</span>
        </div>

        {location && (
          <div className={row}>
            <MapPin size={15} className={icon} />
            <span>{location}</span>
          </div>
        )}

        {github && (
          <div className={row}>
            <Github size={15} className={icon} />
            <a href={github.startsWith("http") ? github : `https://${github}`} target="_blank" rel="noreferrer" className={link}>
              {github}
            </a>
          </div>
        )}

        {website && (
          <div className={row}>
            <Globe size={15} className={icon} />
            <a href={website.startsWith("http") ? website : `https://${website}`} target="_blank" rel="noreferrer" className={link}>
              {website}
            </a>
          </div>
        )}
      </div>

      {tags.length > 0 && (
        <div className={`mt-5 pt-5 border-t ${DIVIDER} flex flex-wrap gap-2`}>
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-slate-100 dark:bg-white/[0.07] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-zinc-300"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

AboutMeCard.propTypes = {
  user: PropTypes.object,
  userData: PropTypes.object,
  onOpenEditModal: PropTypes.func,
  onEditProfile: PropTypes.func,
};