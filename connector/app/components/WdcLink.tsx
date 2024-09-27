import React from "react";
import { Link } from "react-router-dom";

interface WdcLinkProps {
  to: string;
  children?: React.ReactNode;
}

function WdcLink({ to, children }: WdcLinkProps): React.ReactElement {
  return <Link to={to}>{children}</Link>;
}

export default WdcLink;
