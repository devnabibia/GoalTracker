import React from "react";
import Head from "next/head";
import Workspace from "../../components/Dashboard/Workspace";

const DashboardPage = () => (
  <>
    <Head>
      <title>Workspace · GoalTracker</title>
      <meta name="description" content="Your personal goals and productivity workspace." />
    </Head>
    <Workspace />
  </>
);

export default DashboardPage;
