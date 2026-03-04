import { useState } from "react";
import { Link } from "react-router-dom";
import useLogin from "../../hooks/useLogin.js";

const LOGIN_GIF_PATH = "/chat%20Ui.gif";
const LOGIN_FALLBACK_IMAGE = "/chat%20Ui.gif";

const Login = () => {
  const [username, setUsername] = useState(
    localStorage.getItem("chat-remember-username") || ""
  );
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(
    Boolean(localStorage.getItem("chat-remember-username"))
  );
  const [showPassword, setShowPassword] = useState(false);
  const [gifSrc, setGifSrc] = useState(LOGIN_GIF_PATH);

  const { loading, login } = useLogin();

  const handleSubmit = async (e) => {
    e.preventDefault();
    await login(username, password, rememberMe);
  };

  return (
    <div className="w-full max-w-4xl px-2 mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 rounded-xl shadow-md bg-base-200/80 border border-base-300 backdrop-blur-sm overflow-hidden">
        <div className="w-full p-4 sm:p-6">
          <h1 className="text-3xl font-semibold text-center text-base-content">
            Login
            <span className="text-primary"> Chatty</span>
          </h1>

          <form onSubmit={handleSubmit}>
            <div>
              <label className="label p-2">
                <span className="text-base label-text">Username or Email</span>
              </label>
              <input
                type="text"
                placeholder="Enter username or email"
                className="w-full input input-bordered h-10"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div>
              <label className="label">
                <span className="text-base label-text">Password</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter Password"
                  className="w-full input input-bordered h-10 pr-16"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-blue-600"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between mt-2">
              <label className="label cursor-pointer gap-2">
                <input
                  type="checkbox"
                  className="checkbox checkbox-sm"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span className="text-sm label-text">Remember Me</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-sm hover:underline hover:text-blue-600"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="button"
              className="btn btn-block btn-sm mt-2 bg-white text-black border border-slate-300"
              disabled
              title="Google login can be added with OAuth setup"
            >
              Login with Google (Coming Soon)
            </button>

            <Link
              to="/signup"
              className="text-sm hover:underline hover:text-blue-600 mt-2 inline-block"
            >
              {"Don't"} have an account?
            </Link>

            <div>
              <button className="btn btn-block btn-sm mt-2" disabled={loading}>
                {loading ? (
                  <span className="loading loading-spinner "></span>
                ) : (
                  "Login"
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="hidden md:flex items-center justify-center bg-base-100/60 p-6">
          <div className="relative w-full max-w-[290px] h-[500px] rounded-2xl overflow-hidden bg-white shadow-xl">
            <img
              src={gifSrc}
              alt="Welcome to Chatty"
              className="w-full h-full object-cover scale-[1.18]"
              onError={() => setGifSrc(LOGIN_FALLBACK_IMAGE)}
            />

            <div className="absolute left-0 right-0 bottom-20 h-10 bg-white" />

            <Link
              to="/signup"
              className="absolute left-1/2 -translate-x-1/2 bottom-5 w-[152px] h-[34px] inline-flex items-center justify-center text-sm font-medium rounded-full bg-pink-500 hover:bg-pink-600 text-white border-none"
            >
              Start Chat
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Login;
