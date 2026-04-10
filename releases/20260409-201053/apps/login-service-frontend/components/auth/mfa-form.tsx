"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { redirectToOsFrontend } from "@/lib/os-frontend-redirect";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot
} from "@/components/ui/input-otp";

import { ArrowLeft, RefreshCw } from "lucide-react";

interface OtpValidationProps {
  onBack?: () => void;
}

export function OtpValidation({ onBack }: OtpValidationProps) {
  const router = useRouter();
  const search = useSearchParams();

  const email = search.get("email") || "";
  const org = search.get("org") || "";

  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lastSubmitTime, setLastSubmitTime] = useState(0);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);

  // 5 minutes countdown = 300 sec
  const RESEND_TIMEOUT = 300;
  const [timeLeft, setTimeLeft] = useState(RESEND_TIMEOUT);

  // countdown timer
  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [timeLeft]);

  // Cooldown timer effect for failed attempts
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

  const maskedEmail = (() => {
    const [user, domain] = email.split("@");
    if (!user || !domain) return email;
    const maskedUser =
      user.length <= 2
        ? user[0] + "*"
        : user[0] + "*".repeat(user.length - 2) + user[user.length - 1];
    return `${maskedUser}@${domain}`;
  })();

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  };

  // AUTO VERIFY when 6 digits entered (but not during cooldown or after max attempts)
  useEffect(() => {
    if (otp.length === 6 && cooldownRemaining === 0 && failedAttempts < 5) {
      handleVerify();
    }
  }, [otp, cooldownRemaining, failedAttempts]);

 const handleBack = () => {
  router.push("/auth/login");

  // Call custom callback if parent passed one
  if (typeof onBack === "function") {
    onBack();
  }
};


  const handleVerify = async () => {
    // Prevent rapid submissions (minimum 1 second between attempts)
    const now = Date.now();
    if (now - lastSubmitTime < 1000) {
      setError("Please wait before trying again");
      return;
    }

    // Check cooldown period
    if (now < cooldownUntil) {
      const remainingSeconds = Math.ceil((cooldownUntil - now) / 1000);
      setError(`Please wait ${remainingSeconds} seconds before trying again`);
      return;
    }

    // Check if we've exceeded maximum attempts (5 attempts = redirect to login)
    if (failedAttempts >= 5) {
      setError("Too many failed attempts. Redirecting to login...");
      setTimeout(() => {
        router.push('/auth/login');
      }, 2000);
      return;
    }

    setIsLoading(true);
    setError("");
    setLastSubmitTime(now);

    try {
      const res = await fetch(`/api/auth/verify-mfa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyCode: org, email, token: otp }),
      });

      const data = await res.json();

      if (data.success) {
        const token = data.token || null;
        const ticket = data.ticket || null;
        const companyCode = data.user?.companyCode || org;
        const loginEmail = data.user?.email || email;

        // Store authentication data
        if (token) {
          localStorage.setItem('authToken', token);
        }
        if (ticket) {
          localStorage.setItem('theone_auth_ticket_v1', ticket);
        }
        
        if (data.user) {
          localStorage.setItem('userInfo', JSON.stringify({
            ...data.user,
            companyCode,
            displayName: data.user.displayName || email.split('@')[0]
          }));
        }
        
        // Reset failed attempts on success
        setFailedAttempts(0);
        setCooldownUntil(0);

        if (data.passwordChangeRequired) {
          router.push("/auth/change-password");
        } else {
          const redirected = redirectToOsFrontend({
            token,
            ticket,
            email: loginEmail,
            companyCode,
          });
          if (!redirected) {
            router.push("/dashboard");
          }
        }
      } else {
        // Failed MFA verification
        const newFailedAttempts = failedAttempts + 1;
        setFailedAttempts(newFailedAttempts);
        
        // Clear OTP input
        setOtp("");
        
        // Progressive cooldown: 2s, 5s, 10s, 20s, 30s
        let cooldownSeconds = 0;
        if (newFailedAttempts >= 2) {
          cooldownSeconds = Math.min(30, Math.pow(2, newFailedAttempts - 1));
          setCooldownUntil(now + cooldownSeconds * 1000);
        }

        // Check if we should redirect to login after this attempt
        if (newFailedAttempts >= 5) {
          setError("Too many failed attempts. Redirecting to login page...");
          setTimeout(() => {
            router.push('/auth/login');
          }, 3000);
        } else {
          const errorMessage = data.message || "Invalid verification code.";
          if (cooldownSeconds > 0) {
            setError(`${errorMessage} Please wait ${cooldownSeconds} seconds before trying again.`);
          } else {
            setError(`${errorMessage} (${newFailedAttempts}/5 attempts)`);
          }
        }
      }
    } catch (e) {
      console.error('MFA verification error:', e);
      setError("Network error. Please try again.");
      setOtp("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (timeLeft > 0) return;

    setIsResending(true);
    setError("");

    try {
      await fetch(`/api/auth/resend-mfa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyCode: org, email }),
      });

      setTimeLeft(RESEND_TIMEOUT);
    } catch (e) {
      setError("Failed to resend code.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader className="space-y-1">
        <div className="flex items-center justify-between mb-2">
          <Button variant="ghost" size="sm" onClick={handleBack} className="p-2">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </div>

        <CardTitle className="text-2xl font-semibold text-center">
          Verify Your Email
        </CardTitle>

        <CardDescription className="text-center">
          We sent a 6-digit code to{" "}
          <span className="font-medium text-foreground">{maskedEmail}</span>
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">

          {/* Countdown */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Code expires in:</span>
              <span className="font-medium text-foreground">
                {formatTime(timeLeft)}
              </span>
            </div>

            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-1000 ease-linear"
                style={{
                  width: `${(timeLeft / RESEND_TIMEOUT) * 100}%`,
                }}
              />
            </div>
          </div>

          {/* OTP input */}
          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              value={otp}
              onChange={(v) => {
                setOtp(v);
                setError("");
              }}
              disabled={isLoading}
            >
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>

          {error && (
            <p className="text-sm text-destructive text-center">{error}</p>
          )}

          {/* Failed attempts indicator */}
          {failedAttempts > 0 && failedAttempts < 5 && (
            <div className="text-sm text-center">
              <div className="text-orange-600">
                Failed attempts: {failedAttempts}/5
              </div>
              {cooldownRemaining > 0 && (
                <div className="text-red-600 font-medium">
                  Please wait {cooldownRemaining} seconds before trying again
                </div>
              )}
            </div>
          )}

          {/* Verify Button (shown only for UX but auto-submit handles it) */}
          <Button
            type="button"
            className="w-full"
            disabled={isLoading || otp.length !== 6 || cooldownRemaining > 0 || failedAttempts >= 5}
            onClick={handleVerify}
          >
            {isLoading ? "Verifying..." : 
             cooldownRemaining > 0 ? `Wait ${cooldownRemaining}s` :
             failedAttempts >= 5 ? "Too many attempts" :
             "Verify Code"}
          </Button>

          {/* Resend */}
          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Didn't receive the code?
            </p>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResend}
              disabled={isResending || timeLeft > 0}
              className={`text-sm transition-opacity ${
                timeLeft > 0
                  ? "opacity-40 cursor-not-allowed"
                  : "hover:text-blue-500"
              }`}
            >
              {isResending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : timeLeft > 0 ? (
                `Resend available in ${formatTime(timeLeft)}`
              ) : (
                "Resend Code"
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
