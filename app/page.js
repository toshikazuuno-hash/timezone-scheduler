'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { nanoid } from 'nanoid';
import { Calendar, Users, Clock, ArrowRight } from 'lucide-react';

export default function HomePage() {
  const [meetingName, setMeetingName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const router = useRouter();

  const createMeeting = async (e) => {
    e.preventDefault();
    
    if (!meetingName.trim()) {
      alert('ミーティング名を入力してください');
      return;
    }

    setIsCreating(true);

    try {
      const meetingId = nanoid(10);
      
      await addDoc(collection(db, 'meetings'), {
        id: meetingId,
        name: meetingName.trim(),
        users: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      router.push(`/meeting/${meetingId}`);
    } catch (error) {
      console.error('Error creating meeting:', error);
      alert('ミーティングの作成に失敗しました。もう一度お試しください。');
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-indigo-600 rounded-2xl mb-6 shadow-lg">
            <Clock className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            タイムゾーン会議調整ツール
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            世界中の参加者と最適なミーティング時間を見つけましょう
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-12 mb-12">
          <form onSubmit={createMeeting}>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              新しいミーティングを作成
            </h2>
            
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                ミーティング名
              </label>
              <input
                type="text"
                value={meetingName}
                onChange={(e) => setMeetingName(e.target.value)}
                placeholder="例：週次ミーティング、プロジェクトキックオフ"
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl text-lg focus:outline-none focus:border-indigo-500 transition"
                maxLength={100}
                disabled={isCreating}
              />
            </div>

            <button
              type="submit"
              disabled={isCreating || !meetingName.trim()}
              className="w-full bg-indigo-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-indigo-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
            >
              {isCreating ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  作成中...
                </>
              ) : (
                <>
                  ミーティングを作成
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="bg-blue-100 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="font-bold text-gray-800 mb-2">週単位のスケジュール</h3>
            <p className="text-gray-600 text-sm">
              1週間分の予定を一目で確認。ドラッグ操作で簡単に空き時間を選択できます。
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="bg-green-100 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
              <Clock className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-bold text-gray-800 mb-2">タイムゾーン自動変換</h3>
            <p className="text-gray-600 text-sm">
              タンザニア、ニューヨーク、東京など、異なるタイムゾーンを自動で調整します。
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg">
            <div className="bg-purple-100 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="font-bold text-gray-800 mb-2">リアルタイム同期</h3>
            <p className="text-gray-600 text-sm">
              URLを共有するだけで、チーム全員の空き時間をリアルタイムで確認できます。
            </p>
          </div>
        </div>

        <div className="text-center mt-12 text-gray-500 text-sm">
          <p>完全無料 • セットアップ不要 • チーム全員で共有可能</p>
        </div>
      </div>
    </div>
  );
}