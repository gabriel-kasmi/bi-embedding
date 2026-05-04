import React, { useEffect, useState } from "react";
import AuthService from "./AuthService";
import "./iframe.css";

const MetabaseSignedEmbeddingDashboard = () => {
  const [embedUrl, setEmbedUrl] = useState(null);
  const [error, setError] = useState(null);
  const apiUrl = `${AuthService.getApiUrl()}/metabase/dashboard`;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        setEmbedUrl(data.url);
      } catch (error) {
        console.error("Error fetching embed URL:", error);
        setError(error.message);
      }
    };

    fetchData();
  }, [apiUrl]);

  if (error) {
    return <div className="loading-message">Error: {error}</div>;
  }

  return (
    <div className="embed-container">
      {embedUrl ? (
        <iframe src={embedUrl} title="Embedded Dashboard" />
      ) : (
        <div className="loading-message">Loading embedded content...</div>
      )}
    </div>
  );
};

export default MetabaseSignedEmbeddingDashboard;
