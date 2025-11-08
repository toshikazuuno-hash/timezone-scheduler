'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { collection, query, where, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import MeetingScheduler from '@/components/MeetingScheduler';
import { Clock, Copy, Check, AlertCircle } from 'lucide-react';

export default function MeetingPage() {
  const params = useParams();
  const meetingId = params.id;
  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [meetingDocId, setMeetingDocId] = useState(null);

  useEffect(() => {
    if (!meetingId) return;

    const q = query(
      collection(db, 'meetings'),
      where('id', '==', meetingId)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        if (!snapshot.empty) {
          const docData = snapshot.docs[0];
          setMeeting({ ...docData.data(), docId: docData.id });
          setMeetingDocId(docData.id);
          setError(null);
        } else {
          setError('ミーティングが見つかりませんでした');
        }
        setLoading(false);
      },
      (err) => {
        console.error('Error fetching meeting:', err);
        setError('ミーティングの読み込みに失敗しました');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [meetingId]);

  const updateMeetingUsers = async (users) => {
    if (!meetingDocId) return;
    
    try {
      const meetingRef = doc(db, 'meetings', meetingDocId);
      await updateDoc(meetingRef, {
        users: users,
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error('Error updating meeting:', error);
      alert('変更の保存に失敗しました');
    }
  };

  const copyMeetingLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">読み込み中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">エラー</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          
            <a
            href="/"
            className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition"
          >
            トップページに戻る
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-600 p-3 rounded-xl">
                <Clock className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800">
                  {meeting?.name || 'ミーティング'}
                </h1>
                <p className="text-gray-600">
                  このURLを参加者に共有してください
                </p>
              </div>
            </div>
            
            <button
              onClick={copyMeetingLink}
              className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition shadow-md"
            >
              {copied ? (
                <>
                  <Check className="w-5 h-5" />
                  コピーしました！
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5" />
                  URLをコピー
                </>
              )}
            </button>
          </div>
        </div>

        <MeetingScheduler
          initialUsers={meeting?.users || []}
          onUsersUpdate={updateMeetingUsers}
        />
      </div>
    </div>
  );
}