import { Link } from "react-router-dom";

const AuthLayout = ({ subtitle, footerText, footerLinkText, footerLinkTo, children }) => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100 px-4">
      <div className="w-full max-w-md rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
            TaskFlow
          </h1>

          <p className="mt-2 text-sm text-neutral-500">{subtitle}</p>
        </div>

        {children}

        {footerLinkTo && (
          <div className="mt-6 border-t border-neutral-200 pt-5 text-center text-sm text-neutral-600">
            {footerText}{" "}
            <Link
              to={footerLinkTo}
              className="font-medium text-neutral-900 underline-offset-4 hover:underline"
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
