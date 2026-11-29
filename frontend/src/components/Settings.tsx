"use client";

import { useState, useRef, useId } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { User, Lock, SlidersHorizontal, Save, Moon, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  updateProfileAction,
  uploadAvatarAction,
  changePasswordAction,
  updatePreferencesAction,
} from "@/lib/actions/user";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SettingsViewProps } from "@/types/user";

const TABS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Security", icon: Lock },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
] as const;
type TabId = (typeof TABS)[number]["id"];

const INPUT_CLASS =
  "w-full h-10 px-3.5 bg-white border border-input rounded-lg outline-none text-sm font-medium text-ink focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-colors disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const LABEL_CLASS = "block text-sm font-semibold text-slate-700 mb-1.5";
const PRIMARY_BUTTON =
  "rounded-lg gap-2 text-sm h-10 px-5";

export function SettingsView({ user }: SettingsViewProps) {
  const router = useRouter();
  const id = useId();
  const [activeTab, setActiveTab] = useState<TabId>("profile");
  // The panel crossfades when you switch tabs, but not when the page first replaces its
  // loading skeleton (an entrance there would dim the page right after the skeleton left).
  const [tabChanged, setTabChanged] = useState(false);
  const selectTab = (tab: TabId) => {
    setActiveTab(tab);
    setTabChanged(true);
  };
  const panelClass = `rounded-panel border border-line bg-white p-6 elevate${
    tabChanged ? " animate-in fade-in slide-in-from-bottom-1 duration-300" : ""
  }`;
  // One flag per action, so saving one form never disables or spins another.
  const [uploading, setUploading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingTheme, setSavingTheme] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({ profile: null, security: null, preferences: null });
  // The e-mail of a Google account is owned by Google and cannot be changed here.
  const isGoogleAccount = user.authProvider === "GOOGLE";

  const [profileData, setProfileData] = useState({
    username: user.name,
    email: user.email,
  });

  // Uploaded avatars are relative ("/uploads/...") and served through the Next.js
  // /uploads proxy route; Google avatars are absolute URLs.
  const [avatarUrl, setAvatarUrl] = useState(user.avatar || "");

  const [passData, setPassData] = useState({
    currentPassword: "",
    newPassword: "",
  });

  const [themePreference, setThemePreference] = useState(user.themePreference || "LIGHT");
  const isDark = themePreference === "DARK";

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be at most 2 MB.");
      return;
    }

    const previousUrl = avatarUrl;
    const localUrl = URL.createObjectURL(file);
    setAvatarUrl(localUrl);
    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);
    const result = await uploadAvatarAction(formData);
    setUploading(false);
    URL.revokeObjectURL(localUrl);

    if (!result.success) {
      setAvatarUrl(previousUrl);
      toast.error(result.message || "Failed to upload avatar.");
      return;
    }
    setAvatarUrl(result.data.avatar);
    toast.success("Avatar updated successfully!");
    router.refresh();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const result = await updateProfileAction(
      isGoogleAccount ? { username: profileData.username } : profileData,
    );
    setSavingProfile(false);
    if (!result.success) {
      toast.error(result.message || "Could not update profile.");
      return;
    }
    toast.success("Profile updated successfully!");
    router.refresh();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passData.currentPassword || !passData.newPassword) {
      toast.error("Please fill in both password fields.");
      return;
    }
    if (passData.newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.");
      return;
    }
    setSavingPassword(true);
    const result = await changePasswordAction({
      oldPassword: passData.currentPassword,
      newPassword: passData.newPassword,
    });
    if (!result.success) {
      setSavingPassword(false);
      toast.error(result.message || "Failed to change password.");
      return;
    }
    // The backend revokes every token issued before the change, so the
    // current session is no longer valid: sign out and log in again.
    setPassData({ currentPassword: "", newPassword: "" });
    toast.success("Password changed. Please sign in again.");
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await signOut({ callbackUrl: "/login" });
  };

  const handleToggleTheme = async () => {
    if (savingTheme) return;
    const previous = themePreference;
    const next = previous === "LIGHT" ? "DARK" : "LIGHT";

    setThemePreference(next);
    // Apply the theme immediately; the server re-renders <html> with it after saving.
    document.documentElement.classList.toggle("dark", next === "DARK");

    setSavingTheme(true);
    const result = await updatePreferencesAction({ themePreference: next });
    setSavingTheme(false);
    if (!result.success) {
      toast.error(result.message || "Failed to save preference.");
      setThemePreference(previous);
      document.documentElement.classList.toggle("dark", previous === "DARK");
      return;
    }
    router.refresh();
  };

  /** Arrow keys move between tabs (WAI-ARIA tabs pattern). */
  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const index = TABS.findIndex((t) => t.id === activeTab);
    let next = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (index + 1) % TABS.length;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    selectTab(TABS[next].id);
    tabRefs.current[TABS[next].id]?.focus();
  };

  const tabId = (tab: TabId) => `${id}-tab-${tab}`;
  const panelId = (tab: TabId) => `${id}-panel-${tab}`;
  const fieldId = (name: string) => `${id}-${name}`;

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <div
        role="tablist"
        aria-label="Settings sections"
        aria-orientation="vertical"
        onKeyDown={onTabKeyDown}
        className="flex w-full shrink-0 gap-1 overflow-x-auto scrollbar-hide lg:w-56 lg:flex-col"
      >
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={tabId(tab.id)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(tab.id)}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              className={`flex shrink-0 items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors lg:w-full ${
                selected ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-ink"
              }`}
            >
              <tab.icon size={18} aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 min-w-0">
        {activeTab === "profile" && (
          <section
            role="tabpanel"
            id={panelId("profile")}
            aria-labelledby={tabId("profile")}
            className={panelClass}
          >
            <h2 className="type-wide mb-1 text-lg font-bold text-ink">Profile</h2>
            <p className="text-sm text-slate-500 mb-6">Your sign-in name, email and picture.</p>

            <div className="space-y-6 max-w-lg">
              <div className="flex items-center gap-4">
                <Avatar className="size-16 rounded-xl">
                  <AvatarImage src={avatarUrl} alt="Your avatar" className="object-cover" />
                  <AvatarFallback className="rounded-xl bg-indigo-50 text-xl font-bold text-indigo-700">
                    {profileData.username?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-2 rounded-lg border-line text-sm"
                  >
                    {uploading ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Upload size={14} aria-hidden="true" />
                    )}
                    Change avatar
                  </Button>
                  <p className="mt-1 text-xs text-slate-500">PNG, JPEG, GIF or WebP, up to 2 MB.</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div>
                  <label htmlFor={fieldId("username")} className={LABEL_CLASS}>
                    Username
                  </label>
                  <input
                    id={fieldId("username")}
                    type="text"
                    autoComplete="username"
                    value={profileData.username}
                    onChange={(e) => setProfileData({ ...profileData, username: e.target.value })}
                    aria-describedby={fieldId("username-hint")}
                    className={INPUT_CLASS}
                  />
                  <p id={fieldId("username-hint")} className="mt-1 text-xs text-slate-500">
                    You sign in with this name. Changing it changes what you type on the sign-in page.
                  </p>
                </div>
                <div>
                  <label htmlFor={fieldId("email")} className={LABEL_CLASS}>
                    Email
                  </label>
                  <input
                    id={fieldId("email")}
                    type="email"
                    autoComplete="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    disabled={isGoogleAccount}
                    aria-describedby={isGoogleAccount ? fieldId("email-google-hint") : undefined}
                    className={INPUT_CLASS}
                  />
                  {isGoogleAccount && (
                    <p id={fieldId("email-google-hint")} className="mt-1 text-xs text-slate-500">
                      This account signs in with Google, so its email is managed by Google and cannot be
                      changed here.
                    </p>
                  )}
                </div>

                <Button type="submit" disabled={savingProfile} className={PRIMARY_BUTTON}>
                  {savingProfile ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save size={16} aria-hidden="true" />
                  )}
                  Save Changes
                </Button>
              </form>
            </div>
          </section>
        )}

        {activeTab === "security" && (
          <section
            role="tabpanel"
            id={panelId("security")}
            aria-labelledby={tabId("security")}
            className={panelClass}
          >
            <h2 className="type-wide mb-1 text-lg font-bold text-ink">Security</h2>
            <p className="text-sm text-slate-500 mb-6">
              Changing your password signs you out everywhere, including this browser.
            </p>

            <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
              <div>
                <label htmlFor={fieldId("current-password")} className={LABEL_CLASS}>
                  Current Password
                </label>
                <input
                  id={fieldId("current-password")}
                  type="password"
                  autoComplete="current-password"
                  value={passData.currentPassword}
                  onChange={(e) => setPassData({ ...passData, currentPassword: e.target.value })}
                  placeholder="Enter current password"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor={fieldId("new-password")} className={LABEL_CLASS}>
                  New Password
                </label>
                <input
                  id={fieldId("new-password")}
                  type="password"
                  autoComplete="new-password"
                  value={passData.newPassword}
                  onChange={(e) => setPassData({ ...passData, newPassword: e.target.value })}
                  placeholder="Enter new password"
                  aria-describedby={fieldId("new-password-hint")}
                  className={INPUT_CLASS}
                />
                <p id={fieldId("new-password-hint")} className="mt-1 text-xs text-slate-500">
                  At least 6 characters.
                </p>
              </div>

              <div className="pt-4">
                <Button type="submit" disabled={savingPassword} className={PRIMARY_BUTTON}>
                  {savingPassword ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Lock size={16} aria-hidden="true" />
                  )}
                  Update Password
                </Button>
              </div>
            </form>
          </section>
        )}

        {activeTab === "preferences" && (
          <section
            role="tabpanel"
            id={panelId("preferences")}
            aria-labelledby={tabId("preferences")}
            className={panelClass}
          >
            <h2 className="type-wide mb-1 text-lg font-bold text-ink">Preferences</h2>
            <p className="text-sm text-slate-500 mb-6">Saved to your account, so they follow you to other devices.</p>

            <div className="max-w-lg">
              <button
                type="button"
                role="switch"
                aria-checked={isDark}
                onClick={handleToggleTheme}
                disabled={savingTheme}
                className={`w-full flex items-center justify-between rounded-xl border p-3.5 text-left transition-colors ${
                  isDark ? "border-indigo-200 bg-indigo-50/60" : "border-line hover:border-slate-300"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`p-2 rounded-lg ${isDark ? "bg-indigo-900 text-indigo-100" : "bg-slate-100 text-slate-500"}`}
                  >
                    <Moon size={18} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-ink">Dark Mode</span>
                    <span className="block text-xs text-slate-500">{isDark ? "Enabled" : "Disabled"}</span>
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className={`w-10 h-5 rounded-full relative transition-colors ${isDark ? "bg-indigo-600" : "bg-slate-300"}`}
                >
                  <span
                    className={`absolute top-1 w-3 h-3 bg-white rounded-full shadow-sm transition-[left] duration-200 ${isDark ? "left-6" : "left-1"}`}
                  />
                </span>
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
