import { Link } from "react-router-dom";

/** Shown for any address that is not one of the tools. */
export default function NotFoundPage() {
    return (
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
            <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                404
            </p>
            <h1 className="text-2xl font-semibold text-white mt-2 mb-2">
                This page does not exist
            </h1>
            <p className="text-gray-400 text-sm mb-6">
                The address may be mistyped, or the tool may have moved.
            </p>
            <Link
                to="/"
                className="inline-block px-4 py-2 rounded-md bg-gray-700 text-white text-sm font-medium hover:bg-gray-600 transition-colors"
            >
                Back to the tools
            </Link>
        </div>
    );
}
