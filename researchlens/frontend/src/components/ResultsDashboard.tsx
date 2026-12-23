"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  CheckCircle,
  MessageSquare,
  BarChart2,
} from "lucide-react";
import type { SummaryResponse, ScoreResponse } from "@/types";
import { getSummary, getScore } from "@/lib/api";
import ChatWithPaper from "./ChatWithPaper";

const TABS = ["Summary", "Quality Score", "Reviewer Mode", "Chat"] as const;
type Tab = (typeof TABS)[number];

export default function ResultsDashboard({ paperId }: { paperId: string }) {
  const [activeTab, setActiveTab] = useState<Tab>("Summary");
  const [expanded, setExpanded] = useState(false);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [score, setScore] = useState<ScoreResponse | null>(null);
  const [scoreLoading, setScoreLoading] = useState(false);
  const [scoreError, setScoreError] = useState("");

  useEffect(() => {
    let active = true;
    getSummary(paperId)
      .then((data) => { if (active) setSummary(data); })
      .catch((err) => { if (active) setSummaryError(err.message || "Failed to load summary."); })
      .finally(() => { if (active) setSummaryLoading(false); });

    return () => { active = false; };
  }, [paperId]);

  useEffect(() => {
    if (activeTab !== "Quality Score" || score || scoreLoading || scoreError) return;
    setScoreLoading(true);
    getScore(paperId)
      .then((data) => setScore(data))
      .catch((err) => setScoreError(err.message || "Failed to load score."))
      .finally(() => setScoreLoading(false));
  }, [activeTab, paperId, score, scoreLoading, scoreError]);

  const getScoreColor = (value: number) => {
    if (value >= 80) return "text-green-600";
    if (value >= 60) return "text-amber-500";
    return "text-red-500";
  };

  const getScoreBgColor = (value: number) => {
    if (value >= 80) return "bg-green-500";
    if (value >= 60) return "bg-amber-500";
    return "bg-red-500";
  };

  const formatKey = (key: string) =>
    key.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
      <div className="mb-8">
        <Link href="/" className="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-800 mb-6 transition-colors bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-full">
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Back to Upload
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3 flex-wrap">
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Research Paper</h1>
            <span className="px-3 py-1 rounded-md text-sm font-mono font-medium bg-gray-100 text-gray-600 border border-gray-200">
              ID: {paperId}
            </span>
          </div>
          <Link href="/" className="inline-flex items-center justify-center px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg shadow-sm hover:bg-blue-700 transition-all">
            Upload New Paper
          </Link>
        </div>
      </div>

      <div className="flex space-x-1 border-b border-gray-200 mb-8 overflow-x-auto pb-px">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-3 text-sm font-medium whitespace-nowrap transition-colors rounded-t-lg flex items-center ${
              activeTab === tab
                ? "border-b-2 border-blue-600 text-blue-700 bg-blue-50/50"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            }`}
          >
            {tab === "Summary" && <FileText className="w-4 h-4 mr-2" />}
            {tab === "Quality Score" && <BarChart2 className="w-4 h-4 mr-2" />}
            {tab === "Reviewer Mode" && <CheckCircle className="w-4 h-4 mr-2" />}
            {tab === "Chat" && <MessageSquare className="w-4 h-4 mr-2" />}
            {tab}
          </button>
        ))}
      </div>

      <div className="min-h-[400px]">
        {activeTab === "Summary" && (
          <div className="space-y-6">
            {summaryLoading ? (
              <div className="bg-white border border-gray-200 p-12 rounded-2xl shadow-sm text-center">
                <div className="w-10 h-10 mx-auto border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4" />
                <p className="text-gray-500 font-medium">AI is reading and analyzing your paper...</p>
                <p className="text-sm text-gray-400 mt-1">This may take a few moments.</p>
              </div>
            ) : summaryError ? (
              <p className="bg-red-50 text-red-700 p-4 rounded-xl">{summaryError}</p>
            ) : summary ? (
              <>
                <div className="bg-blue-50/50 border border-blue-100 p-6 rounded-2xl shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-blue-500" />
                  <h3 className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-3">One-line summary</h3>
                  <p className="text-xl font-medium text-gray-900 leading-snug">{summary.one_line}</p>
                </div>
                <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Executive summary</h3>
                  <p className="text-gray-700 leading-relaxed text-lg">{summary.executive}</p>
                </div>
                <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Detailed summary</h3>
                  <p className={`text-gray-600 leading-relaxed whitespace-pre-wrap ${!expanded ? "line-clamp-3" : ""}`}>
                    {summary.detailed}
                  </p>
                  {summary.detailed.length > 200 && (
                    <button onClick={() => setExpanded(!expanded)} className="text-xs text-blue-500 mt-2 hover:underline">
                      {expanded ? "Show less" : "Show more"}
                    </button>
                  )}
                </div>
              </>
            ) : null}
          </div>
        )}

        {activeTab === "Quality Score" && (
          <div className="bg-white border border-gray-200 p-8 sm:p-12 rounded-2xl shadow-sm">
            {scoreLoading && <p className="text-center text-gray-500">AI is evaluating your paper...</p>}
            {scoreError && <p className="bg-red-50 text-red-700 p-4 rounded-xl">{scoreError}</p>}
            {score && (
              <div className="space-y-8">
                <div className="text-center">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Overall Score</h3>
                  <div className={`text-7xl font-extrabold tracking-tighter ${getScoreColor(score.overall_score)}`}>
                    {score.overall_score}<span className="text-4xl text-gray-300 font-medium">/100</span>
                  </div>
                </div>
                <div className="max-w-2xl mx-auto pt-8 border-t space-y-6">
                  {Object.entries(score)
                    .filter(([key, value]) => key !== "overall_score" && typeof value === "object" && value !== null)
                    .map(([dimension, item]) => {
                      const dimensionScore = item as { score: number; reason: string };
                      return (
                        <div key={dimension} className="space-y-2">
                          <div className="flex justify-between items-center text-sm font-medium">
                            <span className="text-gray-700">{formatKey(dimension)}</span>
                            <span className={`font-bold ${getScoreColor(dimensionScore.score)}`}>{dimensionScore.score}/100</span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                            <div className={`h-full rounded-full ${getScoreBgColor(dimensionScore.score)}`} style={{ width: `${dimensionScore.score}%` }} />
                          </div>
                          <p className="text-sm text-gray-500">{dimensionScore.reason}</p>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "Reviewer Mode" && (
          <div className="space-y-6">
            <div className="bg-gray-50 border-2 border-dashed border-gray-200 p-8 rounded-2xl text-center">
              <p className="text-gray-500 font-medium text-lg">Reviewer analysis will appear here</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {["Strengths", "Weaknesses", "Reviewer Questions"].map((section) => (
                <div key={section} className="bg-white border border-gray-200 p-6 rounded-2xl h-48 flex flex-col items-center justify-center text-center shadow-sm">
                  <h3 className="font-semibold text-gray-800 mb-2">{section}</h3>
                  <p className="text-sm text-gray-400">Pending AI analysis...</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "Chat" && <ChatWithPaper paperId={paperId} />}
      </div>
    </main>
  );
}
