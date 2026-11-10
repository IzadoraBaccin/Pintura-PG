import { type ReactNode } from 'react';
export default function Head({ eyebrow, title, action }: {
    eyebrow: string;
    title: string;
    action?: ReactNode;
}) { return <div className="page-head"><div><span>{eyebrow}</span><h1>{title}</h1></div>{action}</div>; }
