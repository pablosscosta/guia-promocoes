import { Link } from "react-router";

import { PageTitle } from "../components/PageTitle";
import { messages } from "../i18n/messages";

export function NotFoundPage() {
  return (
    <div className="py-16 text-center">
      <PageTitle title={messages.notFound.title} />
      <h1 className="text-3xl font-bold">{messages.notFound.title}</h1>
      <p className="mt-3 text-muted">{messages.notFound.text}</p>
      <Link to="/" className="mt-6 inline-block font-medium text-brand-700 hover:underline">
        {messages.notFound.home}
      </Link>
    </div>
  );
}
