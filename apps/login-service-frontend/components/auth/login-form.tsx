"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { redirectToOsFrontend } from "@/lib/os-frontend-redirect";
import "@/styles/theone-tokens.css";
import "@/styles/theone-components.css";
import "@/styles/login.css";

export function LoginForm() {
  const router = useRouter();

  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [lastSubmitTime, setLastSubmitTime] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    organization: "",
    account: "",
    password: "",
  });

  const [captcha, setCaptcha] = useState({
    text: "",
    answer: "",
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // CAPTCHA generation
  const generateCaptchaText = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < 5; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const drawCaptcha = (text: string) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f8f9fa";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // lines
    for (let i = 0; i < 5; i++) {
      ctx.strokeStyle = `hsl(${Math.random() * 360}, 50%, 70%)`;
      ctx.beginPath();
      ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.stroke();
    }

    ctx.font = "bold 24px Arial";
    ctx.textBaseline = "middle";

    for (let i = 0; i < text.length; i++) {
      ctx.fillStyle = `hsl(${Math.random() * 360}, 70%, 40%)`;
      ctx.save();

      const x = 20 + i * 25;
      const y = canvas.height / 2 + (Math.random() - 0.5) * 10;

      ctx.translate(x, y);
      ctx.rotate((Math.random() - 0.5) * 0.4);
      ctx.fillText(text[i], 0, 0);
      ctx.restore();
    }

    // dots
    for (let i = 0; i < 50; i++) {
      ctx.fillStyle = `hsl(${Math.random() * 360}, 50%, 60%)`;
      ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
    }
  };

  const refreshCaptcha = () => {
    const newText = generateCaptchaText();
    setCaptcha({
      text: newText,
      answer: "",
    });
    setTimeout(() => drawCaptcha(newText), 0);
  };

  useEffect(() => {
    refreshCaptcha();
  }, []);

  useEffect(() => {
    if (!isCheckingSession && captcha.text) {
      drawCaptcha(captcha.text);
    }
  }, [isCheckingSession, captcha.text]);

  useEffect(() => {
    let cancelled = false;

    const bootstrapExistingSession = async () => {
      const token = localStorage.getItem("authToken");
      const rawUser = localStorage.getItem("userInfo");

      if (!token) {
        if (!cancelled) setIsCheckingSession(false);
        return;
      }

      let storedUser: any = null;
      try {
        storedUser = rawUser ? JSON.parse(rawUser) : null;
      } catch {
        storedUser = null;
      }

      try {
        const res = await fetch("/api/auth/validate", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          throw new Error("Session is invalid");
        }

        const data = await res.json().catch(() => ({}));
        const user = data?.user ?? storedUser ?? {};
        const companyCode = String(user?.companyCode ?? storedUser?.companyCode ?? "").trim().toUpperCase();
        const email = String(user?.email ?? storedUser?.email ?? "").trim();

        if (cancelled) return;

        const redirected = redirectToOsFrontend({
          token,
          email,
          companyCode,
        });

        if (!redirected) {
          setIsCheckingSession(false);
        }
      } catch {
        localStorage.removeItem("authToken");
        localStorage.removeItem("userInfo");
        if (!cancelled) {
          setIsCheckingSession(false);
        }
      }
    };

    void bootstrapExistingSession();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // Cooldown timer effect
  useEffect(() => {
    if (cooldownUntil > Date.now()) {
      const timer = setInterval(() => {
        const remaining = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
        setCooldownRemaining(remaining);

        if (remaining === 0) {
          clearInterval(timer);
        }
      }, 1000);

      return () => clearInterval(timer);
    } else {
      setCooldownRemaining(0);
    }
  }, [cooldownUntil]);

  // Theme toggle
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved === "dark" || saved === "light") {
      setTheme(saved);
      document.documentElement.dataset.theme = saved;
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.dataset.theme = newTheme;
    localStorage.setItem("theme", newTheme);
  };

  // Handle Form Inputs
  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleCaptchaChange = (value: string) => {
    setCaptcha((prev) => ({
      ...prev,
      answer: value.toUpperCase(),
    }));
  };

  const clearSensitiveFields = () => {
    setFormData((prev) => ({
      ...prev,
      password: "",
    }));
    setCaptcha({ text: "", answer: "" });
    refreshCaptcha();
  };

  // Login Logic
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Prevent rapid submissions
    const now = Date.now();
    if (now - lastSubmitTime < 2000) {
      toast.error("Please wait before trying again");
      return;
    }

    // Check cooldown period
    if (now < cooldownUntil) {
      const remainingSeconds = Math.ceil((cooldownUntil - now) / 1000);
      toast.error(`Please wait ${remainingSeconds} seconds before trying again`);
      return;
    }

    // CAPTCHA validation
    if (captcha.answer !== captcha.text) {
      toast.error("CAPTCHA verification failed. Please try again.");
      refreshCaptcha();
      return;
    }

    setIsLoading(true);
    setLastSubmitTime(now);

    try {
      const res = await fetch(`/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyCode: formData.organization,
          account: formData.account,
          password: formData.password,
        }),
      });

      let data: any = null;

      try {
        data = await res.json();
      } catch {
        throw new Error("Invalid response from server");
      }

      if (!res.ok) {
        if (res.status >= 500) {
          // Upstream/service errors should not be counted as credential failures
          refreshCaptcha();
          toast.error("Login service is temporarily unavailable. Please try again.");
          return;
        }

        if (res.status === 423) {
          const lockCooldown = data.remainingSeconds || 300;
          setCooldownUntil(now + lockCooldown * 1000);

          clearSensitiveFields();
          setFailedAttempts(0);

          toast.error(data.message || "Account is locked due to too many failed attempts");
          return;
        }

        if (res.status === 401) {
          const newFailedAttempts =
            typeof data.failedAttempts === "number"
              ? data.failedAttempts
              : failedAttempts + 1;
          const remainingAttempts =
            typeof data.remainingAttempts === "number"
              ? data.remainingAttempts
              : Math.max(0, 5 - newFailedAttempts);
          setFailedAttempts(newFailedAttempts);

          clearSensitiveFields();

          if (typeof data.remainingAttempts === "number") {
            if (remainingAttempts <= 1) {
              toast.error(
                `⚠️ ${data.message} Next failed attempt will lock your account for 5 minutes!`,
                {
                  duration: 6000,
                }
              );
            } else {
              toast.error(data.message);
            }
          } else {
            toast.error(data.message || "Invalid credentials");
          }

          let cooldownSeconds = 0;
          if (newFailedAttempts >= 3) {
            cooldownSeconds = Math.min(60, Math.pow(2, newFailedAttempts - 2) * 5);
            setCooldownUntil(now + cooldownSeconds * 1000);
          }

          return;
        }

        const newFailedAttempts = failedAttempts + 1;
        setFailedAttempts(newFailedAttempts);

        clearSensitiveFields();

        let cooldownSeconds = 0;
        if (newFailedAttempts >= 3) {
          cooldownSeconds = Math.min(60, Math.pow(2, newFailedAttempts - 2) * 5);
          setCooldownUntil(now + cooldownSeconds * 1000);
        }

        const errorMessage = data?.message || `Login failed (${res.status})`;
        if (cooldownSeconds > 0) {
          toast.error(
            `${errorMessage}. Please wait ${cooldownSeconds} seconds before trying again.`
          );
        } else {
          toast.error(`${errorMessage}. Form has been cleared.`);
        }
        return;
      }

      // MFA required
      if (data.mfaRequired) {
        setFormData({
          organization: "",
          account: "",
          password: "",
        });
        setCaptcha({ text: "", answer: "" });
        refreshCaptcha();
        setFailedAttempts(0);
        setCooldownUntil(0);

        router.push(
          `/auth/mfa?email=${encodeURIComponent(formData.account)}&org=${formData.organization}`
        );
        return;
      }

      // Login success
      if (data.success && !data.mfaRequired) {
        const token = data.token || null;
        const ticket = data.ticket || null;
        const companyCode = data.user?.companyCode || formData.organization;
        const loginEmail = data.user?.email || formData.account;

        if (token) {
          localStorage.setItem("authToken", token);
        }
        if (ticket) {
          localStorage.setItem("theone_auth_ticket_v1", ticket);
        }

        if (data.user) {
          localStorage.setItem(
            "userInfo",
            JSON.stringify({
              ...data.user,
              companyCode,
              displayName: data.user.displayName || formData.account.split("@")[0],
            })
          );
        }

        setFormData({
          organization: "",
          account: "",
          password: "",
        });
        setCaptcha({ text: "", answer: "" });
        refreshCaptcha();
        setFailedAttempts(0);
        setCooldownUntil(0);

        const redirected = redirectToOsFrontend({
          token,
          ticket,
          email: loginEmail,
          companyCode,
        });
        if (!redirected) {
          router.push("/auth/login");
        }
        return;
      }

      toast.error(data.message || "Login failed");
    } catch (error) {
      console.error("Login error:", error);

      clearSensitiveFields();

      toast.error("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (isCheckingSession) {
    return (
      <div className="pms-login">
        <main className="pms-login__wrap">
          <section className="to-card pms-login__card" aria-label="Login">
            <div className="pms-login__brand">
              <img className="pms-login__logo" src="/logo.png" alt="THE ONE" />
              <h1 className="pms-login__title">THE ONE</h1>
              <p className="pms-login__subtitle">Laboratory Project Management System</p>
            </div>
            <div className="pms-login__divider" role="presentation"></div>
            <p className="pms-login__hint">Checking your session...</p>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="pms-login">
      <main className="pms-login__wrap">
        <section className="to-card pms-login__card" aria-label="Login">
          {/* Brand Block */}
          <div className="pms-login__brand">
            <img className="pms-login__logo" src="/logo.png" alt="THE ONE" />
            <h1 className="pms-login__title">THE ONE</h1>
            <p className="pms-login__subtitle">Laboratory Project Management System</p>
          </div>

          <div className="pms-login__divider" role="presentation"></div>

          <h2 className="pms-login__heading">Sign In</h2>
          <p className="pms-login__hint">Enter your credentials to access your account</p>

          <form
            className="pms-login__form"
            onSubmit={onSubmit}
            noValidate
            autoComplete="off"
            data-lpignore="true"
          >
            {/* Organization Code */}
            <div className="to-field">
              <label className="to-label" htmlFor="orgCode">
                Organization Code
              </label>
              <input
                id="orgCode"
                className="to-input"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                inputMode="latin"
                placeholder="e.g., THEONE"
                value={formData.organization}
                onChange={(e) => handleInputChange("organization", e.target.value)}
                required
              />
            </div>

            {/* Email */}
            <div className="to-field">
              <label className="to-label" htmlFor="email">
                E-mail
              </label>
              <input
                id="email"
                className="to-input"
                type="email"
                name="pms_email"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="name@company.com"
                value={formData.account}
                onChange={(e) => handleInputChange("account", e.target.value)}
                required
              />
            </div>

            {/* Password */}
            <div className="to-field">
              <label className="to-label" htmlFor="password">
                Password
              </label>

              <div className="pms-login__password">
                <input
                  id="password"
                  className="to-input pms-login__passwordInput"
                  name="pms_password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => handleInputChange("password", e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="to-btn pms-login__eye"
                  data-variant="ghost"
                  aria-label="Toggle password visibility"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <span className="pms-login__eyeIcon" aria-hidden="true">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </span>
                </button>
              </div>
            </div>

            {/* CAPTCHA */}
            <div className="to-field">
              <label className="to-label">CAPTCHA Verification</label>

              <div className="pms-login__captcha">
                <div className="pms-login__captchaBox" aria-label="CAPTCHA image">
                  <canvas
                    ref={canvasRef}
                    className="pms-login__captchaImg"
                    width={200}
                    height={50}
                  />
                  <button
                    type="button"
                    id="captchaRefresh"
                    className="to-btn pms-login__captchaRefresh"
                    data-variant="ghost"
                    aria-label="Refresh CAPTCHA"
                    onClick={refreshCaptcha}
                  >
                    ↻
                  </button>
                </div>

                <input
                  id="captchaText"
                  className="to-input"
                  inputMode="latin"
                  autoComplete="off"
                  placeholder="Enter text"
                  value={captcha.answer}
                  onChange={(e) => handleCaptchaChange(e.target.value)}
                  maxLength={5}
                  required
                />
              </div>

              <div className="to-hint">Tip: CAPTCHA is case-insensitive (if enabled).</div>

              {/* Error Display */}
              {failedAttempts > 0 && (
                <div className="to-error">
                  <div className={failedAttempts >= 4 ? "text-red-600 font-bold" : ""}>
                    Failed attempts: {failedAttempts}
                    {failedAttempts >= 4 && (
                      <div className="text-red-600 font-bold mt-1">
                        ⚠️ Next failed attempt will lock your account for 5 minutes!
                      </div>
                    )}
                  </div>
                  {cooldownRemaining > 0 && (
                    <div className="text-red-600 font-medium mt-1">
                      Please wait {cooldownRemaining} seconds before trying again
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              className="to-btn pms-login__submit"
              data-variant="primary"
              type="submit"
              disabled={isLoading || cooldownRemaining > 0}
            >
              {isLoading ? "Signing In..." : cooldownRemaining > 0 ? `Wait ${cooldownRemaining}s` : "Sign In"}
            </button>

            {/* Links */}
            <div className="pms-login__links">
              <a className="pms-login__link" href="/forgot-password">
                Forget Password?
              </a>
              <a className="pms-login__link" href="/auth/change-password">
                Change Password
              </a>
            </div>

            {/* Footer */}
            <div className="pms-login__footer">
              <button
                type="button"
                className="to-btn"
                data-variant="soft"
                data-size="sm"
                onClick={toggleTheme}
              >
                Toggle Theme
              </button>
              <span className="pms-login__footerText">PMS 2.0</span>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
