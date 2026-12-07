import Image from "next/image";
import Link from "next/link";
import React from "react";
import { toast } from "react-toastify";
import Button from "../../Micro/Button/Button";
import { resetPassword } from "../../Utils/Firebase/Firebase";

const Forgotpassword = () => {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    try {
      await resetPassword(email.trim());
      toast.success("If an account exists for that email, a password reset link has been sent.");
    } catch (error: any) {
      if (error.code === "auth/invalid-email") toast.error("Enter a valid email address.");
      else toast.error("We couldn't send the reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="sm:grid sm:grid-cols-2 overflow-y-hidden min-h-screen 2xl:container 2xl:mx-auto">
      <div className="lg:p-8 p-5">
        <Link href="/" className="flex items-center">
          <Image src="/assets/Navbar/logo.png" alt="GoalTracker logo" width={34} height={34} />
          <span className="pl-1 text-lg font-bold">GoalTracker</span>
        </Link>
        <form className="flex flex-col h-full justify-center max-w-md mx-auto w-full" onSubmit={handleSubmit}>
          <label className="text-2xl sm:py-5 py-8 font-semibold">Reset your password</label>
          <p className="text-sm text-gray-500 mb-6">Enter your account email and we'll send you a secure password reset link.</p>
          <input required autoComplete="email" className="border p-4 rounded-lg" placeholder="Enter your email address" type="email" value={email} onChange={event => setEmail(event.target.value)} />
          <div className="flex mt-6 items-center">
            <Button disabled={loading} className="bg-card text-white w-44 rounded-lg">{loading ? "SENDING..." : "SEND RESET LINK"}</Button>
          </div>
          <Link href="/login" className="w-full flex justify-center bg-black my-8 rounded-lg py-4 text-white">Back to login</Link>
        </form>
      </div>
      <section className="bg-card min-h-screen sm:flex hidden items-center px-5">
        <Image src="/assets/sign.png" alt="A person working toward their goals" width={600} height={400} />
      </section>
    </main>
  );
};

export default Forgotpassword;
