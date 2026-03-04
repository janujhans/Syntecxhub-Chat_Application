import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import useSignup from "../../hooks/useSignup.js";

const CHAT_THEME_GIF = "/chat%20Ui.gif";
const CHAT_THEME_FALLBACK = "/chat%20Ui.gif";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

const getPasswordStrength = (password) => {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z\d]/.test(password)) score += 1;

  if (score <= 2) return { label: "Weak", width: "33%", color: "bg-error" };
  if (score <= 4) return { label: "Medium", width: "66%", color: "bg-warning" };
  return { label: "Strong", width: "100%", color: "bg-success" };
};

const SignUp = () => {
  const [inputs, setInputs] = useState({
    fullName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    gender: "male",
    profileImage: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [imagePreview, setImagePreview] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [touched, setTouched] = useState({});
  const fileInputRef = useRef(null);
  const { loading, signup } = useSignup();

  const passwordStrength = getPasswordStrength(inputs.password);

  const validation = {
    fullName: inputs.fullName.trim().length >= 3,
    username: inputs.username.trim().length >= 3,
    email: emailRegex.test(inputs.email),
    password: strongPasswordRegex.test(inputs.password),
    confirmPassword:
      inputs.confirmPassword.length > 0 && inputs.confirmPassword === inputs.password,
  };

  const getInputClass = (field) => {
    const isTouched = touched[field];
    if (!isTouched) return "input-bordered";
    return validation[field] ? "input-success" : "input-error";
  };

  const processImageFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
      setInputs((prev) => ({ ...prev, profileImage: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    processImageFile(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const payload = {
      ...inputs,
      username: inputs.username.trim() || inputs.email.split("@")[0] || inputs.fullName.replace(/\s+/g, ""),
    };
    await signup(payload);
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto">
      <div className="absolute -top-16 -left-10 w-40 h-40 bg-cyan-400/30 rounded-full blur-2xl animate-pulse" />
      <div className="absolute -bottom-20 -right-10 w-56 h-56 bg-blue-500/30 rounded-full blur-2xl animate-pulse" />

      <div className="relative grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xl shadow-xl">
        <div className="p-4 sm:p-5 bg-base-200/75">
          <h1 className="text-2xl font-bold text-base-content">Create account</h1>
          <p className="text-xs text-base-content/70 mt-1">
            Join Chatty with secure and fast registration.
          </p>

          <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
            <div>
              <label className="text-xs font-medium">Name</label>
              <input
                type="text"
                placeholder="Enter your Full Name"
                className={`input input-sm rounded-xl w-full mt-1 ${getInputClass("fullName")}`}
                value={inputs.fullName}
                onBlur={() => setTouched((prev) => ({ ...prev, fullName: true }))}
                onChange={(e) => setInputs((prev) => ({ ...prev, fullName: e.target.value }))}
              />
            </div>

            <div>
              <label className="text-xs font-medium">Email</label>
              <input
                type="email"
                placeholder="Enter your email address"
                className={`input input-sm rounded-xl w-full mt-1 ${getInputClass("email")}`}
                value={inputs.email}
                onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                onChange={(e) => {
                  const email = e.target.value;
                  setInputs((prev) => ({
                    ...prev,
                    email,
                    username: prev.username || email.split("@")[0] || "",
                  }));
                }}
              />
            </div>

            <div>
              <label className="text-xs font-medium">Username</label>
              <input
                type="text"
                placeholder="Choose a username"
                className={`input input-sm rounded-xl w-full mt-1 ${getInputClass("username")}`}
                value={inputs.username}
                onBlur={() => setTouched((prev) => ({ ...prev, username: true }))}
                onChange={(e) => setInputs((prev) => ({ ...prev, username: e.target.value }))}
              />
            </div>

            <div>
              <label className="text-xs font-medium">Password</label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  className={`input input-sm rounded-xl w-full pr-16 ${getInputClass("password")}`}
                  value={inputs.password}
                  onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                  onChange={(e) => setInputs((prev) => ({ ...prev, password: e.target.value }))}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-primary"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <div className="mt-2">
                <div className="w-full h-2 rounded-full bg-base-300 overflow-hidden">
                  <div className={`h-full ${passwordStrength.color}`} style={{ width: passwordStrength.width }} />
                </div>
                <p className="text-[11px] mt-1 text-base-content/70">Strength: {passwordStrength.label}</p>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium">Confirm Password</label>
              <div className="relative mt-1">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Enter password"
                  className={`input input-sm rounded-xl w-full pr-16 ${getInputClass("confirmPassword")}`}
                  value={inputs.confirmPassword}
                  onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
                  onChange={(e) => setInputs((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-primary"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium">Gender</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <button
                  type="button"
                  className={`btn btn-sm rounded-xl ${inputs.gender === "male" ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setInputs((prev) => ({ ...prev, gender: "male" }))}
                >
                  Male
                </button>
                <button
                  type="button"
                  className={`btn btn-sm rounded-xl ${inputs.gender === "female" ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setInputs((prev) => ({ ...prev, gender: "female" }))}
                >
                  Female
                </button>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium">Profile Picture (optional)</label>
              <div
                className={`mt-1 rounded-xl border-2 border-dashed p-3 text-center cursor-pointer transition ${
                  isDragging ? "border-primary bg-primary/10" : "border-base-300 bg-base-100/50"
                }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => processImageFile(e.target.files?.[0])}
                />
                <p className="text-xs text-base-content/70">Drag & drop image here or click to browse</p>
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Profile preview"
                    className="w-12 h-12 rounded-full object-cover mx-auto mt-2 ring ring-primary/40"
                  />
                ) : null}
              </div>
            </div>

            <button type="submit" className="btn btn-sm btn-primary w-full rounded-xl" disabled={loading}>
              {loading ? <span className="loading loading-spinner loading-sm" /> : "Register"}
            </button>

            <p className="text-xs text-base-content/70 text-center">
              Already have an account?{" "}
              <Link to="/login" className="text-primary font-medium hover:underline">
                Login
              </Link>
            </p>
          </form>
        </div>

        <div className="hidden md:flex items-center justify-center bg-base-100/60 p-6">
          <div className="relative w-full max-w-[290px] h-[500px] rounded-2xl overflow-hidden bg-white shadow-xl">
            <img
              src={CHAT_THEME_GIF}
              alt="Welcome to Chatty"
              className="w-full h-full object-cover scale-[1.18]"
              onError={(e) => {
                e.currentTarget.src = CHAT_THEME_FALLBACK;
              }}
            />
            <div className="absolute left-0 right-0 bottom-20 h-10 bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
