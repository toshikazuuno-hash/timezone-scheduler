'use client';

import React, { useState, useEffect } from 'react';
import { Clock, Users, Calendar, Plus, X, Check, Trash2 } from 'lucide-react';

const TIMEZONES = [
  { value: 'Africa/Dar_es_Salaam', label: 'タンザニア (EAT)', offset: 3 },
  { value: 'America/New_York', label: 'ニューヨーク (EST/EDT)', offset: -5 },
  { value: 'Asia/Tokyo', label: '東京 (JST)', offset: 9 },
  { value: 'Europe/London', label: 'ロンドン (GMT/BST)', offset: 0 },
  { value: 'Asia/Singapore', label: 'シンガポール (SGT)', offset: 8 },
  { value: 'Australia/Sydney', label: 'シドニー (AEDT)', offset: 11 },
  { value: 'America/Los_Angeles', label: 'ロサンゼルス (PST/PDT)', offset: -8 },
  { value: 'Europe/Paris', label: 'パリ (CET/CEST)', offset: 1 },
];

const DAYS = [
  { key: 'sun', label: '日曜日', short: '日' },
  { key: 'mon', label: '月曜日', short: '月' },
  { key: 'tue', label: '火曜日', short: '火' },
  { key: 'wed', label: '水曜日', short: '水' },
  { key: 'thu', label: '木曜日', short: '木' },
  { key: 'fri', label: '金曜日', short: '金' },
  { key: 'sat', label: '土曜日', short: '土' },
];

const HOURS = Array.from({ length: 24 }, (_, i) => i);

const COLORS = [
  'bg-blue-500',
  'bg-green-500',
  'bg-purple-500',
  'bg-pink-500',
  'bg-yellow-500',
  'bg-cyan-500',
  'bg-red-500',
  'bg-indigo-500',
];

export default function MeetingScheduler({ initialUsers, onUsersUpdate }) {
  const [users, setUsers] = useState(initialUsers || []);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragMode, setDragMode] = useState(null);

  useEffect(() => {
    if (users.length > 0 && !selectedUser) {
      setSelectedUser(users[0].id);
    }
  }, [users, selectedUser]);

  useEffect(() => {
    if (onUsersUpdate) {
      onUsersUpdate(users);
    }
  }, [users]);

  useEffect(() => {
    if (initialUsers && initialUsers.length > 0) {
      setUsers(initialUsers);
    } else if (users.length === 0) {
      addUser();
    }
  }, [initialUsers]);

  const addUser = () => {
    const newId = users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
    const newUser = {
      id: newId,
      name: `参加者${newId}`,
      timezone: 'Asia/Tokyo',
      availability: {},
      color: COLORS[newId % COLORS.length],
    };
    setUsers([...users, newUser]);
    setSelectedUser(newId);
  };

  const removeUser = (id) => {
    if (users.length === 1) return;
    const newUsers = users.filter(u => u.id !== id);
    setUsers(newUsers);
    if (selectedUser === id && newUsers.length > 0) {
      setSelectedUser(newUsers[0].id);
    }
  };

  const updateUser = (id, field, value) => {
    setUsers(users.map(u => (u.id === id ? { ...u, [field]: value } : u)));
  };

  const getSlotKey = (day, hour) => `${day}-${hour}`;

  const isSlotAvailable = (userId, day, hour) => {
    const user = users.find(u => u.id === userId);
    return user?.availability?.[getSlotKey(day, hour)] || false;
  };

  const toggleSlot = (userId, day, hour, forceValue = null) => {
    const user = users.find(u => u.id === userId);
    const key = getSlotKey(day, hour);
    const newAvailability = { ...user.availability };
    
    if (forceValue !== null) {
      newAvailability[key] = forceValue;
    } else {
      newAvailability[key] = !newAvailability[key];
    }
    
    updateUser(userId, 'availability', newAvailability);
  };

  const clearAllAvailability = (userId) => {
    updateUser(userId, 'availability', {});
  };

  const handleMouseDown = (day, hour) => {
    setIsDragging(true);
    const currentValue = isSlotAvailable(selectedUser, day, hour);
    setDragMode(currentValue ? 'remove' : 'add');
    toggleSlot(selectedUser, day, hour);
  };

  const handleMouseEnter = (day, hour) => {
    if (!isDragging) return;
    const shouldBeAvailable = dragMode === 'add';
    toggleSlot(selectedUser, day, hour, shouldBeAvailable);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragMode(null);
  };

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDragging) {
        handleMouseUp();
      }
    };
    
    document.addEventListener('mouseup', handleGlobalMouseUp);
    return () => document.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [isDragging]);

  const convertTimeToTimezone = (hour, fromTz, toTz) => {
    const fromOffset = TIMEZONES.find(tz => tz.value === fromTz)?.offset || 0;
    const toOffset = TIMEZONES.find(tz => tz.value === toTz)?.offset || 0;
    const diff = toOffset - fromOffset;
    return (hour + diff + 24) % 24;
  };

  const convertTimeWithDay = (hour, day, fromTz, toTz) => {
    const fromOffset = TIMEZONES.find(tz => tz.value === fromTz)?.offset || 0;
    const toOffset = TIMEZONES.find(tz => tz.value === toTz)?.offset || 0;
    const diff = toOffset - fromOffset;
    
    const newHour = hour + diff;
    let dayShift = 0;
    let finalHour = newHour;
    
    if (newHour < 0) {
      dayShift = -1;
      finalHour = newHour + 24;
    } else if (newHour >= 24) {
      dayShift = 1;
      finalHour = newHour - 24;
    }
    
    const dayIndex = DAYS.findIndex(d => d.key === day);
    const newDayIndex = (dayIndex + dayShift + 7) % 7;
    const newDay = DAYS[newDayIndex].key;
    
    return { hour: finalHour, day: newDay };
  };

  const getCommonAvailability = () => {
    if (users.length === 0) return {};
    
    const common = {};
    const referenceUser = users[0];
    
    DAYS.forEach(day => {
      HOURS.forEach(hour => {
        const isAvailableForAll = users.every(user => {
          const convertedHour = convertTimeToTimezone(
            hour,
            referenceUser.timezone,
            user.timezone
          );
          return isSlotAvailable(user.id, day.key, convertedHour);
        });
        
        if (isAvailableForAll) {
          common[getSlotKey(day.key, hour)] = true;
        }
      });
    });
    
    return common;
  };

  const getAvailabilityCount = (userId) => {
    const user = users.find(u => u.id === userId);
    return Object.values(user?.availability || {}).filter(Boolean).length;
  };

  const currentUser = users.find(u => u.id === selectedUser);
  const commonSlots = getCommonAvailability();
  const commonCount = Object.keys(commonSlots).length;

  if (users.length === 0) {
    return <div>Loading...</div>;
  }

  return (
    <div className="grid lg:grid-cols-4 gap-6">
      <div className="lg:col-span-1">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Users className="w-5 h-5" />
              参加者
            </h2>
            <button
              onClick={addUser}
              className="bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 transition flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              追加
            </button>
          </div>

          <div className="space-y-3">
            {users.map((user) => (
              <div
                key={user.id}
                className={`p-4 rounded-xl border-2 cursor-pointer transition ${
                  selectedUser === user.id
                    ? 'border-indigo-600 bg-indigo-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedUser(user.id)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 flex-1">
                    <div className={`w-4 h-4 rounded flex-shrink-0 ${user.color}`} />
                    <input
                      type="text"
                      value={user.name}
                      onChange={(e) =>
                        updateUser(user.id, 'name', e.target.value)
                      }
                      onClick={(e) => e.stopPropagation()}
                      className="font-semibold text-gray-800 bg-transparent border-none outline-none focus:bg-white focus:px-2 focus:border focus:border-indigo-300 rounded w-full"
                    />
                  </div>
                  {users.length > 1 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeUser(user.id);
                      }}
                      className="text-gray-400 hover:text-red-500 transition flex-shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <select
                  value={user.timezone}
                  onChange={(e) =>
                    updateUser(user.id, 'timezone', e.target.value)
                  }
                  onClick={(e) => e.stopPropagation()}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-indigo-500 mb-2"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>空き時間: {getAvailabilityCount(user.id)}時間</span>
                  {selectedUser === user.id && getAvailabilityCount(user.id) > 0 && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm('この参加者の空き時間をすべてクリアしますか?')) {
                          clearAllAvailability(user.id);
                        }
                      }}
                      className="text-red-500 hover:text-red-700 flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      クリア
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {commonCount > 0 && (
            <div className="mt-6 p-4 bg-green-50 border-2 border-green-200 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <Check className="w-5 h-5 text-green-600" />
                <h3 className="font-bold text-green-800">
                  共通の空き時間
                </h3>
              </div>
              <p className="text-green-700 text-sm">
                全員が参加可能な時間帯が<strong>{commonCount}時間</strong>あります
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-3">
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              {currentUser?.name}の週間スケジュール
            </h2>
          </div>

          <div className="mb-4 p-4 bg-blue-50 rounded-xl">
            <p className="text-sm text-blue-800">
              <strong>使い方:</strong> 
              ドラッグして空き時間を選択できます。緑色のセルは全員が参加可能な時間帯です。
            </p>
          </div>

          <div 
            className="overflow-x-auto"
            onMouseLeave={handleMouseUp}
          >
            <div className="inline-block min-w-full">
              <div className="flex">
                <div className="w-20 flex-shrink-0" />
                <div className="flex flex-1">
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      className="flex-1 text-center text-xs font-semibold text-gray-600 pb-2 min-w-[32px]"
                    >
                      {hour}
                    </div>
                  ))}
                </div>
              </div>

              {DAYS.map((day) => (
                <div key={day.key} className="flex items-center mb-1">
                  <div className="w-20 flex-shrink-0 text-sm font-semibold text-gray-700 pr-2">
                    {day.label}
                  </div>
                  <div className="flex flex-1 gap-0.5">
                    {HOURS.map((hour) => {
                      const isSelected = isSlotAvailable(currentUser?.id, day.key, hour);
                      const slotKey = getSlotKey(day.key, hour);
                      const isCommon = commonSlots[slotKey];
                      
                      const availableUsers = users.filter(user => {
                        const convertedHour = convertTimeToTimezone(
                          hour,
                          currentUser?.timezone,
                          user.timezone
                        );
                        return isSlotAvailable(user.id, day.key, convertedHour);
                      });

                      return (
                        <div
                          key={hour}
                          onMouseDown={() => handleMouseDown(day.key, hour)}
                          onMouseEnter={() => handleMouseEnter(day.key, hour)}
                          className={`flex-1 h-12 border cursor-pointer transition-all select-none min-w-[32px] relative group ${
                            isCommon
                              ? 'bg-green-500 border-green-600 hover:bg-green-600'
                              : isSelected
                              ? `${currentUser?.color} border-indigo-400 hover:opacity-90`
                              : 'bg-gray-50 border-gray-200 hover:bg-indigo-100'
                          }`}
                          title={`${day.label} ${hour}:00`}
                        >
                          {availableUsers.length > 0 && (
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-10 pointer-events-none">
                              <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 whitespace-nowrap">
                                <div className="font-semibold mb-1">{day.label} {hour}:00</div>
                                <div>{availableUsers.map(u => u.name).join(', ')}</div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <h3 className="text-lg font-bold text-gray-800 mb-4">
              全参加者の週間比較
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              ※ {currentUser?.name}のタイムゾーン（{TIMEZONES.find(tz => tz.value === currentUser?.timezone)?.label}）で表示
              <br />
              色が濃いほど参加可能な人数が多いことを示します
            </p>
  
            <div className="overflow-x-auto">
              <div className="inline-block min-w-full">
                <div className="flex mb-2">
                  <div className="w-20 flex-shrink-0" />
                  <div className="flex flex-1">
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        className="flex-1 text-center text-xs font-semibold text-gray-600 pb-2 min-w-[32px]"
                      >
                        {hour}
                      </div>
                    ))}
                  </div>
                </div>

                {DAYS.map((day) => (
                  <div key={day.key} className="flex items-center mb-1">
                    <div className="w-20 flex-shrink-0 text-sm font-semibold text-gray-700 pr-2">
                      {day.label}
                    </div>
                    <div className="flex flex-1 gap-0.5">
                      {HOURS.map((hour) => {
                        const availableUsers = users.filter(user => {
                          const converted = convertTimeWithDay(
                            hour,
                            day.key,
                            currentUser?.timezone,
                            user.timezone
                          );
                          return isSlotAvailable(user.id, converted.day, converted.hour);
                        });
                        
                        const availableCount = availableUsers.length;
                        const totalUsers = users.length;
                        const percentage = totalUsers > 0 ? availableCount / totalUsers : 0;
                        
                        let bgColor = 'bg-gray-100';
                        if (percentage === 1) {
                          bgColor = 'bg-green-600';
                        } else if (percentage >= 0.75) {
                          bgColor = 'bg-green-500';
                        } else if (percentage >= 0.5) {
                          bgColor = 'bg-green-400';
                        } else if (percentage >= 0.25) {
                          bgColor = 'bg-green-300';
                        } else if (percentage > 0) {
                          bgColor = 'bg-green-200';
                        }

                        return (
                          <div
                            key={hour}
                            className={`flex-1 h-12 border border-gray-200 transition-all min-w-[32px] relative group ${bgColor}`}
                            title={`${day.label} ${hour}:00`}
                          >
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-10 pointer-events-none">
                              <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 whitespace-nowrap">
                                <div className="font-semibold mb-1">
                                  {day.label} {hour}:00
                                </div>
                                <div className="mb-1">
                                  参加可能: <strong>{availableCount}/{totalUsers}人</strong>
                                </div>
                                {availableUsers.length > 0 && (
                                  <div className="text-xs">
                                    {availableUsers.map(u => u.name).join(', ')}
                                  </div>
                                )}
                                {availableUsers.length === 0 && (
                                  <div className="text-xs text-gray-400">
                                    参加可能な人なし
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            {availableCount > 0 && (
                              <div className="flex items-center justify-center h-full text-xs font-semibold text-white">
                                {availableCount}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-4 text-xs text-gray-600">
              <span className="font-semibold">凡例:</span>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-green-600 rounded"></div>
                <span>全員参加可能</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-green-400 rounded"></div>
                <span>半数以上</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-green-200 rounded"></div>
                <span>一部参加可能</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-gray-100 border border-gray-200 rounded"></div>
                <span>参加不可</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}