import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useAuthContext } from "../../context/AuthContext";
import { useAppearance } from "../../context/AppearanceContext";
import fetchWithRefresh from "../../utils/FetchWithRefresh";

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const SettingsPanel = () => {
  const { authUser, setAuthUser } = useAuthContext();
  const { prefs, savePrefs } = useAppearance();
  const [savingProfile, setSavingProfile] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState("");
  const [securityLoading, setSecurityLoading] = useState(true);
  const [securityInfo, setSecurityInfo] = useState({
    twoFactorEnabled: false,
    recoveryEmail: "",
    sessions: [],
    loginActivity: [],
  });
  const [profileForm, setProfileForm] = useState({
    fullName: authUser?.fullName || "",
    username: authUser?.username || "",
    bio: authUser?.bio || "",
    status: authUser?.status || "",
    email: authUser?.email || "",
    phoneNumber: authUser?.phoneNumber || "",
    profilePic: authUser?.profilePic || "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [securityForm, setSecurityForm] = useState({
    twoFactorEnabled: false,
    recoveryEmail: "",
  });

  useEffect(() => {
    setProfileForm({
      fullName: authUser?.fullName || "",
      username: authUser?.username || "",
      bio: authUser?.bio || "",
      status: authUser?.status || "",
      email: authUser?.email || "",
      phoneNumber: authUser?.phoneNumber || "",
      profilePic: authUser?.profilePic || "",
    });
  }, [authUser]);

  const loadSecurity = async () => {
    setSecurityLoading(true);
    try {
      const res = await fetchWithRefresh("/auth/security");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load security settings");
      setSecurityInfo(data);
      setSecurityForm({
        twoFactorEnabled: Boolean(data.twoFactorEnabled),
        recoveryEmail: data.recoveryEmail || "",
      });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSecurityLoading(false);
    }
  };

  useEffect(() => {
    loadSecurity();
  }, []);

  const handleProfileSave = async () => {
    setSavingProfile(true);
    try {
      const res = await fetchWithRefresh("/users/profile", {
        method: "PUT",
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile");
      const merged = { ...authUser, ...data };
      setAuthUser(merged);
      localStorage.setItem("chat-user", JSON.stringify(merged));
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    const base64 = await fileToBase64(file);
    setProfileForm((prev) => ({ ...prev, profilePic: base64 }));
  };

  const checkUsername = async () => {
    const username = profileForm.username.trim();
    if (!username) return;
    setUsernameStatus("Checking...");
    try {
      const res = await fetchWithRefresh(
        `/users/username-availability?username=${encodeURIComponent(username)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Check failed");
      setUsernameStatus(data.available ? "Username available" : "Username not available");
    } catch {
      setUsernameStatus("Unable to verify now");
    }
  };

  const handleSecuritySave = async () => {
    try {
      const res = await fetchWithRefresh("/auth/security", {
        method: "PUT",
        body: JSON.stringify(securityForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update security settings");
      setSecurityInfo((prev) => ({
        ...prev,
        twoFactorEnabled: data.twoFactorEnabled,
        recoveryEmail: data.recoveryEmail,
      }));
      toast.success("Security settings updated");
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleChangePassword = async () => {
    try {
      const res = await fetchWithRefresh("/auth/change-password", {
        method: "PUT",
        body: JSON.stringify(passwordForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to change password");
      toast.success(data.message || "Password changed");
      localStorage.removeItem("chat-user");
      localStorage.removeItem("chat-token");
      setAuthUser(null);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleLogoutAll = async () => {
    try {
      const res = await fetchWithRefresh("/auth/logout-all", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to logout from all devices");
      toast.success(data.message || "Logged out from all devices");
      localStorage.removeItem("chat-user");
      localStorage.removeItem("chat-token");
      setAuthUser(null);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const revokeSession = async (sessionId) => {
    try {
      const res = await fetchWithRefresh(`/auth/sessions/${sessionId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to revoke session");
      toast.success(data.message || "Session revoked");
      loadSecurity();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmation = window.prompt("Type DELETE to confirm account deletion");
    if (confirmation !== "DELETE") return;
    const password = window.prompt("Enter your password");
    if (!password) return;

    try {
      const res = await fetchWithRefresh("/auth/delete-account", {
        method: "DELETE",
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete account");
      toast.success(data.message || "Account deleted");
      localStorage.removeItem("chat-user");
      localStorage.removeItem("chat-token");
      setAuthUser(null);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const sessions = useMemo(() => securityInfo.sessions || [], [securityInfo.sessions]);
  const loginActivity = useMemo(() => securityInfo.loginActivity || [], [securityInfo.loginActivity]);

  return (
    <div className="flex-1 overflow-y-auto p-2 space-y-4">
      <section className="space-y-2">
        <h3 className="font-semibold">Profile Management</h3>
        <div className="flex items-center gap-3">
          <div className="avatar">
            <div className="w-14 rounded-full">
              <img src={profileForm.profilePic || authUser?.profilePic} alt="profile" />
            </div>
          </div>
          <input type="file" className="file-input file-input-bordered file-input-sm" onChange={handleAvatarUpload} />
        </div>
        <input
          className="input input-bordered input-sm w-full"
          placeholder="Full name"
          value={profileForm.fullName}
          onChange={(e) => setProfileForm((prev) => ({ ...prev, fullName: e.target.value }))}
        />
        <input
          className="input input-bordered input-sm w-full"
          placeholder="Username"
          value={profileForm.username}
          onBlur={checkUsername}
          onChange={(e) => setProfileForm((prev) => ({ ...prev, username: e.target.value }))}
        />
        {usernameStatus ? <p className="text-xs text-base-content/70">{usernameStatus}</p> : null}
        <input
          className="input input-bordered input-sm w-full"
          placeholder="Email"
          value={profileForm.email}
          onChange={(e) => setProfileForm((prev) => ({ ...prev, email: e.target.value }))}
        />
        <input
          className="input input-bordered input-sm w-full"
          placeholder="Phone number"
          value={profileForm.phoneNumber}
          onChange={(e) => setProfileForm((prev) => ({ ...prev, phoneNumber: e.target.value }))}
        />
        <input
          className="input input-bordered input-sm w-full"
          placeholder="Bio"
          value={profileForm.bio}
          onChange={(e) => setProfileForm((prev) => ({ ...prev, bio: e.target.value }))}
        />
        <input
          className="input input-bordered input-sm w-full"
          placeholder="Status"
          value={profileForm.status}
          onChange={(e) => setProfileForm((prev) => ({ ...prev, status: e.target.value }))}
        />
        <button type="button" className="btn btn-sm btn-primary" disabled={savingProfile} onClick={handleProfileSave}>
          {savingProfile ? "Saving..." : "Save Profile"}
        </button>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold">Security Settings</h3>
        <label className="label cursor-pointer justify-between">
          <span className="text-sm">Enable 2FA</span>
          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={securityForm.twoFactorEnabled}
            onChange={(e) =>
              setSecurityForm((prev) => ({ ...prev, twoFactorEnabled: e.target.checked }))
            }
          />
        </label>
        <input
          className="input input-bordered input-sm w-full"
          placeholder="Recovery email"
          value={securityForm.recoveryEmail}
          onChange={(e) => setSecurityForm((prev) => ({ ...prev, recoveryEmail: e.target.value }))}
        />
        <button type="button" className="btn btn-sm btn-outline" onClick={handleSecuritySave}>
          Save Security
        </button>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input
            className="input input-bordered input-sm"
            type="password"
            placeholder="Current password"
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
          />
          <input
            className="input input-bordered input-sm"
            type="password"
            placeholder="New password"
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
          />
          <input
            className="input input-bordered input-sm"
            type="password"
            placeholder="Confirm new password"
            value={passwordForm.confirmPassword}
            onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
          />
        </div>
        <button type="button" className="btn btn-sm btn-outline" onClick={handleChangePassword}>
          Change Password
        </button>
        <button type="button" className="btn btn-sm btn-warning" onClick={handleLogoutAll}>
          Logout All Devices
        </button>

        <div>
          <p className="text-sm font-medium">Active Sessions</p>
          {securityLoading ? <span className="loading loading-spinner loading-sm" /> : null}
          <div className="space-y-2 mt-2">
            {sessions.map((session) => (
              <div key={session.sessionId} className="border border-base-300 rounded p-2">
                <p className="text-xs">{session.userAgent}</p>
                <p className="text-[11px] opacity-70">{session.ip}</p>
                <p className="text-[11px] opacity-70">
                  Last active: {new Date(session.lastActiveAt).toLocaleString()}
                </p>
                {!session.revokedAt ? (
                  <button
                    type="button"
                    className="btn btn-xs btn-outline mt-1"
                    onClick={() => revokeSession(session.sessionId)}
                  >
                    Revoke
                  </button>
                ) : (
                  <span className="text-xs text-error">Revoked</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="text-sm font-medium">Login Activity</p>
          <div className="space-y-1 mt-2">
            {loginActivity.slice(0, 8).map((item, index) => (
              <p key={`${item.loggedInAt}-${index}`} className="text-xs opacity-75">
                {new Date(item.loggedInAt).toLocaleString()} - {item.userAgent}
              </p>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold">Appearance & Themes</h3>
        <select
          className="select select-bordered select-sm w-full"
          value={prefs.themeMode}
          onChange={(e) => savePrefs({ themeMode: e.target.value })}
        >
          <option value="light">Light Theme</option>
          <option value="dark">Dark Theme</option>
          <option value="system">System Default</option>
          <option value="custom">Custom Theme</option>
        </select>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs">
            Primary color
            <input
              type="color"
              className="input input-bordered input-sm w-full p-1"
              value={prefs.primaryColor}
              onChange={(e) => savePrefs({ primaryColor: e.target.value })}
            />
          </label>
          <label className="text-xs">
            Chat bubble color
            <input
              type="color"
              className="input input-bordered input-sm w-full p-1"
              value={prefs.bubbleColor}
              onChange={(e) => savePrefs({ bubbleColor: e.target.value })}
            />
          </label>
        </div>
        <input
          className="input input-bordered input-sm w-full"
          placeholder="Wallpaper URL"
          value={prefs.wallpaperUrl}
          onChange={(e) => savePrefs({ wallpaperUrl: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            className="select select-bordered select-sm w-full"
            value={prefs.fontSize}
            onChange={(e) => savePrefs({ fontSize: e.target.value })}
          >
            <option value="sm">Small font</option>
            <option value="md">Medium font</option>
            <option value="lg">Large font</option>
          </select>
          <select
            className="select select-bordered select-sm w-full"
            value={prefs.bubbleStyle}
            onChange={(e) => savePrefs({ bubbleStyle: e.target.value })}
          >
            <option value="rounded">Rounded bubbles</option>
            <option value="square">Square bubbles</option>
          </select>
        </div>
        <label className="label cursor-pointer justify-between">
          <span className="text-sm">Compact mode</span>
          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={prefs.compactMode}
            onChange={(e) => savePrefs({ compactMode: e.target.checked })}
          />
        </label>
        <label className="label cursor-pointer justify-between">
          <span className="text-sm">Animations</span>
          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={prefs.animationsEnabled}
            onChange={(e) => savePrefs({ animationsEnabled: e.target.checked })}
          />
        </label>
        <label className="label cursor-pointer justify-between">
          <span className="text-sm">Reduced motion</span>
          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={prefs.reducedMotion}
            onChange={(e) => savePrefs({ reducedMotion: e.target.checked })}
          />
        </label>
        <label className="label cursor-pointer justify-between">
          <span className="text-sm">High contrast mode</span>
          <input
            type="checkbox"
            className="toggle toggle-sm"
            checked={prefs.highContrast}
            onChange={(e) => savePrefs({ highContrast: e.target.checked })}
          />
        </label>
      </section>

      <section className="space-y-2">
        <h3 className="font-semibold text-error">Danger Zone</h3>
        <button type="button" className="btn btn-sm btn-error" onClick={handleDeleteAccount}>
          Delete Account
        </button>
      </section>
    </div>
  );
};

export default SettingsPanel;
