"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, EyeOff, RefreshCw } from "lucide-react";


const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

if (!backendUrl) {
  throw new Error(
    "NEXT_PUBLIC_BACKEND_URL is not defined. Did you forget to rebuild Next.js?"
  );
}

useEffect(() => {
  if (process.env.NODE_ENV === "development") {
    console.log("backendUrl:", backendUrl);
  }
}, []);
export function LoginForm() {
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [lastSubmitTime, setLastSubmitTime] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  const [formData, setFormData] = useState({
    organization: "",
    account: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);

  const [captcha, setCaptcha] = useState({
    text: "",
    answer: "",
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // --------------------------------------------------
  // CAPTCHA FUNCTIONS
  // --------------------------------------------------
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

  // --------------------------------------------------
  // Handle Form Inputs
  // --------------------------------------------------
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

  // --------------------------------------------------
  // FINAL Login Logic (connected to API)
  // --------------------------------------------------
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Prevent rapid submissions (minimum 2 seconds between attempts)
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
      const res = await fetch(`${backendUrl}/api/auth/login`, {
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
        // backend did not return JSON
        throw new Error("Invalid response from server");
      }

      if (!res.ok) {
        // Handle specific error codes
        if (res.status === 423) {
          // Account locked - use server-provided remaining time
          const lockCooldown = data.remainingSeconds || 300; // 5 minutes default
          setCooldownUntil(now + lockCooldown * 1000);
          
          // Clear the form
          setFormData({
            organization: "",
            account: "",
            password: "",
          });
          setCaptcha({ text: "", answer: "" });
          refreshCaptcha();
          
          // Reset failed attempts counter since this is a server-side lock
          setFailedAttempts(0);
          
          toast.error(data.message || "Account is locked due to too many failed attempts");
          return;
        }

        // Handle 401 Unauthorized with detailed feedback
        if (res.status === 401) {
          const newFailedAttempts = data.failedAttempts || failedAttempts + 1;
          setFailedAttempts(newFailedAttempts);
          
          // Clear the form after failed attempt
          setFormData({
            organization: "",
            account: "",
            password: "",
          });
          setCaptcha({ text: "", answer: "" });
          refreshCaptcha();

          // Show detailed error message with remaining attempts
          if (data.remainingAttempts !== undefined) {
            if (data.remainingAttempts <= 1) {
              toast.error(`⚠️ ${data.message} Next failed attempt will lock your account for 5 minutes!`, {
                duration: 6000, // Show longer for important warning
              });
            } else {
              toast.error(data.message);
            }
          } else {
            toast.error(data.message || "Invalid credentials");
          }

          // Apply progressive cooldown for repeated attempts
          let cooldownSeconds = 0;
          if (newFailedAttempts >= 3) {
            cooldownSeconds = Math.min(60, Math.pow(2, newFailedAttempts - 2) * 5);
            setCooldownUntil(now + cooldownSeconds * 1000);
          }

          return;
        }

        // Handle other failed login attempts
        const newFailedAttempts = failedAttempts + 1;
        setFailedAttempts(newFailedAttempts);
        
        // Clear the form after failed attempt
        setFormData({
          organization: "",
          account: "",
          password: "",
        });
        setCaptcha({ text: "", answer: "" });
        refreshCaptcha();

        // Progressive cooldown: 5s, 10s, 30s, 60s, etc.
        let cooldownSeconds = 0;
        if (newFailedAttempts >= 3) {
          cooldownSeconds = Math.min(60, Math.pow(2, newFailedAttempts - 2) * 5);
          setCooldownUntil(now + cooldownSeconds * 1000);
        }

        const errorMessage = data?.message || `Login failed (${res.status})`;
        if (cooldownSeconds > 0) {
          toast.error(`${errorMessage}. Please wait ${cooldownSeconds} seconds before trying again.`);
        } else {
          toast.error(`${errorMessage}. Form has been cleared.`);
        }
        return;
      }

      // MFA required → go to MFA screen
      if (data.mfaRequired) {
        // Clear form on successful login (MFA required)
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
        // Store authentication data
        if (data.token) {
          localStorage.setItem('authToken', data.token);
        }
        
        if (data.user) {
          localStorage.setItem('userInfo', JSON.stringify({
            ...data.user,
            companyCode: formData.organization,
            displayName: data.user.displayName || formData.account.split('@')[0]
          }));
        }
        
        // Clear form on successful login
        setFormData({
          organization: "",
          account: "",
          password: "",
        });
        setCaptcha({ text: "", answer: "" });
        refreshCaptcha();
        setFailedAttempts(0);
        setCooldownUntil(0);
        
        router.push("/dashboard");
        return;
      }

      // Fallback for other cases
      toast.error(data.message || "Login failed");
      
    } catch (error) {
      console.error('Login error:', error);
      
      // Clear form on network error as well
      setFormData({
        organization: "",
        account: "",
        password: "",
      });
      setCaptcha({ text: "", answer: "" });
      refreshCaptcha();
      
      toast.error("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }



  return (
    <Card className="w-full max-w-md">
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-semibold text-center">Sign In</CardTitle>
        <CardDescription className="text-center">
          Enter your credentials to access your account
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={onSubmit}  className="space-y-4">
          {/* Organization Code */}
          <div className="space-y-2">
            <Label htmlFor="organization">Organization Code</Label>
            <Input
              id="organization"
              type="text"
              placeholder="Enter your organization code"
              value={formData.organization}
              onChange={(e) => handleInputChange("organization", e.target.value)}
              required
            />
          </div>

          {/* Account */}
          <div className="space-y-2">
            <Label htmlFor="account">Email</Label>
            <Input
              id="account"
              type="email"
              placeholder="Enter your email"
              value={formData.account}
              onChange={(e) => handleInputChange("account", e.target.value)}
              required
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={formData.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
                required
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* CAPTCHA */}
          <div className="space-y-2">
            <Label>CAPTCHA Verification</Label>
            <div className="flex items-center gap-2">
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  width={150}
                  height={50}
                  className="border rounded-md bg-gray-50"
                />
                <button
                  type="button"
                  onClick={refreshCaptcha}
                  className="absolute -top-2 -right-2 p-1 bg-white border rounded-full shadow-sm"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              </div>

              <Input
                type="text"
                placeholder="Enter text"
                value={captcha.answer}
                onChange={(e) => handleCaptchaChange(e.target.value)}
                required
                className="w-32"
                maxLength={5}
              />
            </div>
          </div>

          {/* Submit */}
          {failedAttempts > 0 && (
            <div className="text-sm text-center">
              <div className={`${failedAttempts >= 4 ? 'text-red-600 font-bold' : 'text-orange-600'}`}>
                Failed attempts: {failedAttempts}
                {failedAttempts >= 4 && (
                  <div className="text-red-600 font-bold mt-1">
                    ⚠️ WARNING: Next failed attempt will lock your account for 5 minutes!
                  </div>
                )}
              </div>
              {cooldownRemaining > 0 && (
                <div className="text-red-600 font-medium">
                  Please wait {cooldownRemaining} seconds before trying again
                </div>
              )}
            </div>
          )}
          
          <Button 
            type="submit" 
            disabled={isLoading || cooldownRemaining > 0} 
            className="w-full"
          >
            {isLoading ? "Signing In..." : cooldownRemaining > 0 ? `Wait ${cooldownRemaining}s` : "Sign In"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
