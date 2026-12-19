import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Flame,
  Info,
  Plus,
  Trophy,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader.jsx';
import StatCard from '../../components/ui/StatCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
import {
  createCustomChallenge,
  fetchChallenges,
  joinChallenge,
  logChallengeProgress,
} from '../../lib/api.js';

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState([]);
  const [stats, setStats] = useState({
    totalPoints: 0,
    badgesEarned: [],
    activeCount: 0,
    completedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [showCustomForm, setShowCustomForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetCount, setTargetCount] = useState('7');
  const [pointsReward, setPointsReward] = useState('50');
  const [badgeName, setBadgeName] = useState('Custom Eco Finisher');
  const [creating, setCreating] = useState(false);

  const loadChallenges = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchChallenges();
      setChallenges(data.challenges || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load challenges.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChallenges();
  }, [loadChallenges]);

  const handleJoin = async (id) => {
    setBusyId(id);
    try {
      await joinChallenge(id);
      toast.success('Joined challenge!');
      await loadChallenges();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to join challenge');
    } finally {
      setBusyId(null);
    }
  };

  const handleLogProgress = async (id) => {
    setBusyId(id);
    try {
      const res = await logChallengeProgress(id, { increment: 1 });
      if (res.pointsNewlyAwarded > 0) {
        toast.success(
          `Challenge completed! +${res.pointsNewlyAwarded} habit points & "${res.userChallenge.badgeEarned}" badge earned.`
        );
      } else {
        toast.success('Self-reported progress logged');
      }
      await loadChallenges();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to log progress');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await createCustomChallenge({
        title: title.trim(),
        description: description.trim(),
        category: 'custom',
        targetCount: Number(targetCount),
        unitLabel: 'days',
        pointsReward: Number(pointsReward),
        badgeName: badgeName.trim(),
      });
      toast.success('Custom challenge created and joined!');
      setShowCustomForm(false);
      setTitle('');
      setDescription('');
      await loadChallenges();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create challenge');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Green Challenges"
        description="Join habit sprints, log self-reported progress, and earn achievement badges."
        badge={<Badge variant="amber">Self-Reported Habits</Badge>}
        actions={
          <Button variant="primary" onClick={() => setShowCustomForm(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Custom Challenge
          </Button>
        }
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-950/65 p-3.5 text-xs text-amber-100"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
        <span>
          <strong>Self-reported progress:</strong> Challenge check-ins are
          self-reported and are not independently verified. Gamification points
          track habit consistency—they are separate from actual kg CO₂e reductions.
        </span>
      </div>

      {/* Personal Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Habit Points"
          value={stats.totalPoints}
          unit="pts"
          hint="Gamification score (not kg CO₂e)"
          icon={Flame}
        />
        <StatCard
          label="Active Challenges"
          value={stats.activeCount}
          hint="Currently in progress"
          icon={Trophy}
        />
        <StatCard
          label="Completed"
          value={stats.completedCount}
          hint="Finished self-reported sprints"
          icon={CheckCircle2}
        />
        <StatCard
          label="Badges Earned"
          value={stats.badgesEarned.length}
          hint="Unique completion awards"
          icon={Award}
        />
      </div>

      {/* Earned Badges */}
      {stats.badgesEarned.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#059669]" aria-hidden="true" />
              Earned Achievement Badges
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {stats.badgesEarned.map((badge) => (
              <Badge key={badge} variant="emerald" className="px-3 py-1 text-xs">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                {badge}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Create Custom Challenge Modal */}
      {showCustomForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="challenge-modal-title"
        >
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={() => setShowCustomForm(false)}
          />
          <Card className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto border-white/20 bg-slate-950/55 shadow-2xl shadow-black/50 backdrop-blur-xl">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle id="challenge-modal-title">
                  Create Custom Sustainability Challenge
                </CardTitle>
                <CardDescription>
                  Personal self-reported habit goal
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomForm(false)}
                aria-label="Close custom challenge form"
                className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </CardHeader>
            <CardContent>
            <form onSubmit={handleCreateCustom} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ch-title" className="block text-xs font-medium text-emerald-100">
                  Challenge title
                </label>
                <input
                  id="ch-title"
                  type="text"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Reusable Cup Week"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ch-badge" className="block text-xs font-medium text-emerald-100">
                  Badge name
                </label>
                <input
                  id="ch-badge"
                  type="text"
                  required
                  minLength={2}
                  value={badgeName}
                  onChange={(e) => setBadgeName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ch-desc" className="block text-xs font-medium text-emerald-100">
                  Description
                </label>
                <input
                  id="ch-desc"
                  type="text"
                  required
                  minLength={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your daily self-reported commitment"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ch-target" className="block text-xs font-medium text-emerald-100">
                  Target days
                </label>
                <input
                  id="ch-target"
                  type="number"
                  min="1"
                  max="365"
                  required
                  value={targetCount}
                  onChange={(e) => setTargetCount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="ch-pts" className="block text-xs font-medium text-emerald-100">
                  Completion points
                </label>
                <input
                  id="ch-pts"
                  type="number"
                  min="5"
                  max="1000"
                  required
                  value={pointsReward}
                  onChange={(e) => setPointsReward(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#031d0f]/60 px-3 py-2 text-sm focus:border-[#059669] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button variant="outline" onClick={() => setShowCustomForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create & Join'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        </div>
      )}

      {/* Challenges Grid */}
      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-emerald-200/70">
            Loading sustainability challenges...
          </CardContent>
        </Card>
      ) : error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-950/75 p-4 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {challenges.map((ch) => {
            const up = ch.userProgress;
            const pct = up
              ? Math.min(100, Math.round((up.progressCount / up.targetCount) * 100))
              : 0;
            const isCompleted = up?.status === 'completed';

            return (
              <Card key={ch.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col justify-between space-y-4 p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="mint" className="capitalize">
                        {ch.category.replace('_', ' ')}
                      </Badge>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="neutral">Self-reported</Badge>
                        <Badge variant={isCompleted ? 'emerald' : 'neutral'}>
                          {ch.pointsReward} pts
                        </Badge>
                      </div>
                    </div>

                    <h2 className="mt-3 text-base font-semibold text-white">
                      {ch.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-200/80">
                      {ch.description}
                    </p>
                  </div>

                  {up ? (
                    <div className="space-y-3">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-xs font-medium text-emerald-200/80">
                          <span>
                            {up.progressCount} / {up.targetCount} {ch.unitLabel}
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isCompleted ? 'bg-[#14532D]' : 'bg-[#059669]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        {isCompleted ? (
                          <Badge variant="emerald">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Completed · Badge: {up.badgeEarned}
                          </Badge>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busyId === ch.id}
                            onClick={() => handleLogProgress(ch.id)}
                          >
                            {busyId === ch.id
                              ? 'Logging...'
                              : '+1 Day Self-Reported Check-In'}
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs text-emerald-200/70">
                        Target: {ch.targetCount} {ch.unitLabel} · Badge: {ch.badgeName}
                      </span>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={busyId === ch.id}
                        onClick={() => handleJoin(ch.id)}
                      >
                        {busyId === ch.id ? 'Joining...' : 'Join Challenge'}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
