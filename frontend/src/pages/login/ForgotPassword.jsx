import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import fetchWithBaseUrl from "../../utils/FetchWithBaseUrl";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email");
      return;
    }

    setLoading(true);
    try {
      const res = await fetchWithBaseUrl("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || "Failed to process request");
      }

      toast.success(data.message || "Password reset request accepted");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-w-96 mx-auto">
      <div className="w-full p-6 rounded-lg shadow-md bg-gray-400 bg-clip-padding backdrop-filter backdrop-blur-lg bg-opacity-0">
        <h1 className="text-3xl font-semibold text-center text-gray-300">
          Forgot Password
        </h1>

        <form onSubmit={handleSubmit}>
          <div>
            <label className="label p-2">
              <span className="text-base label-text">Email</span>
            </label>
            <input
              type="email"
              placeholder="Enter your account email"
              className="w-full input input-bordered h-10"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <button className="btn btn-block btn-sm mt-4" disabled={loading}>
              {loading ? <span className="loading loading-spinner"></span> : "Submit"}
            </button>
          </div>
        </form>

        <Link
          to="/login"
          className="text-sm hover:underline hover:text-blue-600 mt-3 inline-block"
        >
          Back to Login
        </Link>
      </div>
    </div>
  );
};

export default ForgotPassword;
