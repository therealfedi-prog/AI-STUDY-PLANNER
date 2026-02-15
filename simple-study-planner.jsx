import React, { useState } from 'react';
import { BookOpen, Clock, Loader2, Sparkles, Calendar, Target, Award, ChevronRight, Star, TrendingUp } from 'lucide-react';

export default function StudyPlanGenerator() {
  const [topic, setTopic] = useState('');
  const [duration, setDuration] = useState('8');
  const [hoursPerWeek, setHoursPerWeek] = useState('10');
  const [currentLevel, setCurrentLevel] = useState('beginner');
  const [finalPlan, setFinalPlan] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  const callClaude = async (prompt) => {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 2500,
        messages: [{ role: "user", content: prompt }],
      })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.content.find(item => item.type === "text");
    return content ? content.text : "";
  };

  const parseCurriculumResponse = (response) => {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {}
    
    const modules = [];
    const lines = response.split('\n');
    let currentModule = null;
    
    lines.forEach(line => {
      const moduleMatch = line.match(/(?:Week|Module)\s+(\d+):\s*(.+)/i);
      if (moduleMatch) {
        if (currentModule) modules.push(currentModule);
        currentModule = {
          week: parseInt(moduleMatch[1]),
          title: moduleMatch[2].trim(),
          topics: []
        };
      } else if (currentModule && line.trim().startsWith('-')) {
        currentModule.topics.push(line.replace(/^-\s*/, '').trim());
      }
    });
    
    if (currentModule) modules.push(currentModule);
    return { modules };
  };

  const parseTimeEstimation = (response) => {
    const feasible = /feasible|realistic|achievable|reasonable/i.test(response) && 
                     !/not feasible|unrealistic|too ambitious|insufficient/i.test(response);
    const adjustedHours = response.match(/(\d+)\s*hours?\s*per\s*week/i);
    const adjustedWeeks = response.match(/(\d+)\s*weeks?/i);
    
    return {
      isFeasible: feasible,
      adjustedHoursPerWeek: adjustedHours ? parseInt(adjustedHours[1]) : null,
      adjustedDuration: adjustedWeeks ? parseInt(adjustedWeeks[1]) : null
    };
  };

  const parseCriticResponse = (response) => {
    const approved = /approved|good|solid|reasonable|well-structured/i.test(response) && 
                    !/major concern|serious issue|significant problem|unrealistic/i.test(response);
    
    return { approved };
  };

  const generateStudyPlan = async () => {
    setIsGenerating(true);
    setFinalPlan(null);
    setProgress(0);

    try {
      setProgress(10);
      await new Promise(resolve => setTimeout(resolve, 300));

      setProgress(25);
      const curriculumPrompt = `Create a simple study plan for learning "${topic}".

Student level: ${currentLevel}
Time available: ${duration} weeks, ${hoursPerWeek} hours per week

Make it easy to understand. Create ${duration} weekly modules.

Return ONLY valid JSON:
{
  "modules": [
    {
      "week": 1,
      "title": "Simple module name",
      "topics": ["Topic 1", "Topic 2", "Topic 3"]
    }
  ]
}`;

      const curriculumResponse = await callClaude(curriculumPrompt);
      const curriculum = parseCurriculumResponse(curriculumResponse);
      
      setProgress(50);
      await new Promise(resolve => setTimeout(resolve, 300));

      const timePrompt = `Is this study plan realistic?

Topic: "${topic}"
Level: ${currentLevel}
Plan: ${curriculum.modules?.length || duration} modules in ${duration} weeks
Time: ${hoursPerWeek} hours per week

Answer: Is it realistic? If not, suggest better hours per week or duration.`;

      const timeResponse = await callClaude(timePrompt);
      const timeAnalysis = parseTimeEstimation(timeResponse);
      
      setProgress(75);
      await new Promise(resolve => setTimeout(resolve, 300));

      const criticPrompt = `Review this study plan quickly:

Topic: ${topic}
Level: ${currentLevel}
Duration: ${timeAnalysis.adjustedDuration || duration} weeks
Hours: ${timeAnalysis.adjustedHoursPerWeek || hoursPerWeek} per week
Modules: ${curriculum.modules?.length || 0}

Is this plan good? Just say if it's approved or needs work.`;

      const criticResponse = await callClaude(criticPrompt);
      const criticAnalysis = parseCriticResponse(criticResponse);
      
      setProgress(100);

      setFinalPlan({
        topic,
        finalDuration: timeAnalysis.adjustedDuration || duration,
        finalHours: timeAnalysis.adjustedHoursPerWeek || hoursPerWeek,
        level: currentLevel,
        curriculum: curriculum.modules || [],
        approved: criticAnalysis.approved && timeAnalysis.isFeasible,
        totalHours: (timeAnalysis.adjustedDuration || duration) * (timeAnalysis.adjustedHoursPerWeek || hoursPerWeek)
      });

    } catch (error) {
      alert('Oops! Something went wrong. Please try again.');
    } finally {
      setIsGenerating(false);
      setProgress(0);
    }
  };

  const getLevelEmoji = (level) => {
    const emojis = {
      beginner: '🌱',
      intermediate: '🚀',
      advanced: '⚡'
    };
    return emojis[level] || '📚';
  };

  const getLevelColor = (level) => {
    const colors = {
      beginner: 'from-green-400 to-emerald-500',
      intermediate: 'from-blue-400 to-cyan-500',
      advanced: 'from-purple-400 to-pink-500'
    };
    return colors[level] || 'from-gray-400 to-gray-500';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl mb-4 shadow-lg">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-2">
            Learn Anything
          </h1>
          <p className="text-lg text-gray-600">
            Get your perfect study plan in seconds
          </p>
        </div>

        {!finalPlan && !isGenerating && (
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6">
            
            <div>
              <label className="block text-lg font-bold text-gray-900 mb-3">
                What do you want to learn? 📚
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Type anything... like 'Piano' or 'Cooking' or 'Math'"
                className="w-full px-5 py-4 text-lg border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-lg font-bold text-gray-900 mb-3">
                How good are you right now? 
              </label>
              <div className="grid grid-cols-3 gap-3">
                <button
                  onClick={() => setCurrentLevel('beginner')}
                  className={`p-4 rounded-2xl border-2 transition-all ${
                    currentLevel === 'beginner'
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-3xl mb-1">🌱</div>
                  <div className="font-bold text-sm">Just Starting</div>
                </button>
                <button
                  onClick={() => setCurrentLevel('intermediate')}
                  className={`p-4 rounded-2xl border-2 transition-all ${
                    currentLevel === 'intermediate'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-3xl mb-1">🚀</div>
                  <div className="font-bold text-sm">Know Some</div>
                </button>
                <button
                  onClick={() => setCurrentLevel('advanced')}
                  className={`p-4 rounded-2xl border-2 transition-all ${
                    currentLevel === 'advanced'
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-3xl mb-1">⚡</div>
                  <div className="font-bold text-sm">Pretty Good</div>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-lg font-bold text-gray-900 mb-3">
                  How many weeks? ⏰
                </label>
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  min="1"
                  max="52"
                  className="w-full px-5 py-4 text-lg border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-lg font-bold text-gray-900 mb-3">
                  Hours per week? 📅
                </label>
                <input
                  type="number"
                  value={hoursPerWeek}
                  onChange={(e) => setHoursPerWeek(e.target.value)}
                  min="1"
                  max="40"
                  className="w-full px-5 py-4 text-lg border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              onClick={generateStudyPlan}
              disabled={!topic}
              className="w-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 text-white py-5 rounded-2xl font-bold text-xl hover:shadow-2xl hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all duration-300"
            >
              ✨ Create My Study Plan
            </button>
          </div>
        )}

        {isGenerating && (
          <div className="bg-white rounded-3xl shadow-2xl p-12 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mb-6 animate-pulse">
              <Loader2 className="w-10 h-10 text-white animate-spin" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Creating your perfect plan...
            </h2>
            <div className="w-full bg-gray-200 rounded-full h-3 mb-4 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-gray-600 text-lg">
              {progress < 30 && 'Thinking about what you need to learn...'}
              {progress >= 30 && progress < 60 && 'Making sure the plan works...'}
              {progress >= 60 && 'Almost ready!'}
            </p>
          </div>
        )}

        {finalPlan && (
          <div className="space-y-6 animate-fade-in">
            
            <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
              <div className="text-center mb-8">
                <div className={`inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br ${getLevelColor(finalPlan.level)} rounded-full mb-4 text-3xl`}>
                  {getLevelEmoji(finalPlan.level)}
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                  Your {finalPlan.topic} Journey
                </h2>
                {finalPlan.approved ? (
                  <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-4 py-2 rounded-full font-bold">
                    ✓ This plan is perfect for you!
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 bg-yellow-100 text-yellow-700 px-4 py-2 rounded-full font-bold">
                    ⚠ Good plan, but could be better
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-4 text-center">
                  <Calendar className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                  <div className="text-3xl font-bold text-blue-600">{finalPlan.finalDuration}</div>
                  <div className="text-sm text-gray-600 font-medium">weeks</div>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-4 text-center">
                  <Clock className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                  <div className="text-3xl font-bold text-purple-600">{finalPlan.finalHours}</div>
                  <div className="text-sm text-gray-600 font-medium">hours/week</div>
                </div>
                <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-2xl p-4 text-center">
                  <Award className="w-6 h-6 text-pink-600 mx-auto mb-2" />
                  <div className="text-3xl font-bold text-pink-600">{finalPlan.totalHours}</div>
                  <div className="text-sm text-gray-600 font-medium">total hours</div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <BookOpen className="w-6 h-6 text-blue-600" />
                  What You'll Learn
                </h3>
                
                {finalPlan.curriculum.map((module, idx) => (
                  <div
                    key={idx}
                    className="bg-gradient-to-r from-gray-50 to-white border-2 border-gray-100 rounded-2xl p-5 hover:border-blue-200 hover:shadow-lg transition-all"
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center text-white font-bold text-lg">
                        {module.week}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-900 text-xl mb-3">
                          {module.title}
                        </h4>
                        <div className="space-y-2">
                          {module.topics?.slice(0, 3).map((topic, topicIdx) => (
                            <div key={topicIdx} className="flex items-start gap-2 text-gray-700">
                              <Star className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                              <span className="text-base leading-relaxed">{topic}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <ChevronRight className="w-6 h-6 text-gray-400 flex-shrink-0" />
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setFinalPlan(null)}
                className="w-full mt-8 bg-gradient-to-r from-blue-500 to-purple-500 text-white py-4 rounded-2xl font-bold text-lg hover:shadow-xl hover:scale-105 transition-all"
              >
                🎯 Create Another Plan
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
      `}</style>
    </div>
  );
}
