"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/hooks/useTranslation";

export default function OTPWithPhone() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const { verifyOTPWithPhone, resendOTPToPhone, isAuthenticated } = useAuth();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(59);
  const [canResend, setCanResend] = useState(false);
  
  // استقبال country_code و phone منفصلين
  const fullPhone = searchParams.get("phone") || "";
  const isLogin = searchParams.get("isLogin") === "true";
  const isRegister = searchParams.get("isRegister") === "true";
  
  // استخراج country_code و phone من الرقم الكامل
  let countryCode = "+20";
  let phoneNumber = fullPhone;
  
  if (fullPhone.startsWith("+20")) {
    countryCode = "+20";
    phoneNumber = fullPhone.substring(3);
  } else if (fullPhone.startsWith("+966")) {
    countryCode = "+966";
    phoneNumber = fullPhone.substring(4);
  } else if (fullPhone.startsWith("+971")) {
    countryCode = "+971";
    phoneNumber = fullPhone.substring(4);
  } else if (fullPhone.startsWith("+")) {
    // معالجة عامة
    const match = fullPhone.match(/^\+(\d{1,4})(.+)$/);
    if (match) {
      countryCode = `+${match[1]}`;
      phoneNumber = match[2];
    }
  }

  // التحقق من وجود رقم الهاتف
  useEffect(() => {
    if (!fullPhone) {
      toast.error(t("auth.phoneRequiredForOTP"));
      setTimeout(() => router.push("/auth/login"), 2000);
    }
  }, [fullPhone, router, t]);

  // إذا كان المستخدم مسجل دخول بالفعل
  useEffect(() => {
    if (isAuthenticated) {
      router.push("/");
    }
  }, [isAuthenticated, router]);

  // مؤقت إعادة الإرسال
  useEffect(() => {
    if (timeLeft > 0 && !canResend) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !canResend) {
      setCanResend(true);
    }
  }, [timeLeft, canResend]);

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(0, 1);
    setOtp(newOtp);
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpValue = otp.join("");

    if (otpValue.length !== 6) {
      toast.error(t("auth.otpRequired"));
      return;
    }

    setIsLoading(true);

    const result = await verifyOTPWithPhone(otpValue, phoneNumber, countryCode);

    if (result.success) {
      toast.success(t("auth.otpVerified"), {
        duration: 2000,
      });
      
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1500);
    } else {
      toast.error(result.message || t("auth.otpInvalid"));
    }

    setIsLoading(false);
  };

  const handleResendCode = async () => {
    if (!canResend) {
      toast.error(t("auth.waitBeforeResend"));
      return;
    }
    
    setIsLoading(true);

    const result = await resendOTPToPhone(phoneNumber, countryCode);

    if (result.success) {
      toast.success(result.message || t("auth.codeResent"), {
        duration: 3000,
      });
      setCanResend(false);
      setTimeLeft(59);
      setOtp(["", "", "", "", "", ""]);
      setTimeout(() => {
        document.getElementById("otp-0")?.focus();
      }, 100);
    } else {
      toast.error(result.message || t("auth.resendFailed"), {
        duration: 4000,
      });
    }

    setIsLoading(false);
  };

  // تحديد النصوص حسب الحالة
  const getTitle = () => {
    if (isLogin) return t("auth.otpLoginVerification");
    if (isRegister) return t("auth.otpRegisterVerification");
    return t("auth.otpVerification");
  };

  const getMessage = () => {
    if (isLogin) return t("auth.otpLoginMessage");
    if (isRegister) return t("auth.otpRegisterMessage");
    return t("auth.otpDefaultMessage");
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-l from-[#bdcbf12a] to-[#feecea3b] flex items-center justify-center p-4">
        <div className="lg:max-w-md w-full bg-white rounded-2xl shadow-lg p-6 md:p-8">
          <div className="text-center mb-8">
            <h1 className="text-xl font-bold text-gray-800 mb-2">
              {getTitle()}
            </h1>
            <p className="text-gray-500 text-sm">
              {getMessage()}
            </p>
            <p className="text-gray-700 font-medium mt-2 direction-ltr" dir="ltr">
              {`${countryCode} ${phoneNumber}  `}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="flex justify-between lg:gap-2 mb-6 flex-row-reverse">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  disabled={isLoading}
                  className="w-10 h-10 md:w-14 md:h-14 text-center text-xl font-bold border-2 border-gray-300 rounded-[8px] focus:border-[#23A6F0] focus:ring-2 focus:ring-[#23A6F0]/20 outline-none transition-all disabled:opacity-50"
                  maxLength={1}
                />
              ))}
            </div>

            <div className="text-center mb-6">
              {!canResend ? (
                <p className="text-gray-500 text-sm">
                  {t("auth.resendWait")}{" "}
                  <span className="text-[#23A6F0] font-medium">
                    {t("auth.resendSeconds", { seconds: timeLeft.toString().padStart(2, "0") })}
                  </span>
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={isLoading}
                  className="text-[#23A6F0] font-medium hover:underline transition disabled:opacity-50"
                >
                  {t("auth.resendCode")}
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-[#23A6F0] text-white rounded-[8px] hover:bg-[#23A6F0] transition disabled:opacity-50 font-medium"
            >
              {isLoading ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2"></span>
                  {t("auth.verifying")}
                </>
              ) : (
                t("auth.verify")
              )}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}