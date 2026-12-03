import { Link } from "react-router-dom";

const AuthLayout = ({ subtitle, footerText, footerLinkText, footerLinkTo, children }) => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-md rounded-lg border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="mb-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-sm font-semibold text-white">
              T
            </div>
            <h1 className="text-xl font-bold tracking-tight text-zinc-900">
              TaskFlow
            </h1>
          </div>

          <p className="mt-3 text-sm text-zinc-500">{subtitle}</p>
        </div>

        {children}

        {footerLinkTo && (
          <div className="mt-6 border-t border-zinc-200 pt-5 text-center text-sm text-zinc-600">
            {footerText}{" "}
            <Link
              to={footerLinkTo}
              className="font-medium text-blue-600 underline-offset-4 hover:underline"
            >
              {footerLinkText}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthLayout;
