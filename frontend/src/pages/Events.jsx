import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { Calendar, MapPin, Clock, Users, Plus, CheckCircle } from 'lucide-react';

const Events = () => {
    const { user } = useContext(AuthContext);
    const [events, setEvents] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

    // Form State (Staff)
    const [formData, setFormData] = useState({ title: '', description: '', location: '', google_form_link: '', target_department: 'All', target_year: 'All' });
    const [eventDate, setEventDate] = useState('');
    const [eventTime, setEventTime] = useState('12:00');
    const [eventAmPm, setEventAmPm] = useState('PM');
    const [registrationDeadline, setRegistrationDeadline] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        setIsLoading(true);
        try {
            const res = await api.get('events/');
            setEvents(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const combinedDateString = `${eventDate} ${eventTime} ${eventAmPm}`;
            const parsedDate = new Date(combinedDateString).toISOString();

            await api.post('events/', {
                ...formData,
                date: parsedDate,
                registration_deadline: registrationDeadline ? new Date(registrationDeadline).toISOString() : null,
            });
            setShowForm(false);
            setFormData({ title: '', description: '', location: '', google_form_link: '', target_department: 'All', target_year: 'All' });
            setEventDate('');
            setRegistrationDeadline('');
            fetchEvents();
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.registration_deadline?.[0] || "Failed to create event");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRegister = async (eventId) => {
        try {
            await api.post(`events/${eventId}/register/`);
            alert("Successfully registered for the event!");
            fetchEvents(); // Optional: Refresh to show registered status if implemented
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.detail || "Registration failed or already registered");
            fetchEvents(); // Registration may have closed while the page was open
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <Calendar className="text-indigo-500" size={32} />
                        Campus Events
                    </h1>
                    <p className="text-gray-500 mt-1">Discover and register for upcoming activities.</p>
                </div>
                {user.role === 'Staff' && (
                    <button
                        onClick={() => setShowForm(!showForm)}
                        className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                        <Plus size={20} />
                        Create Event
                    </button>
                )}
            </div>

            {showForm && user.role === 'Staff' && (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-in fade-in slide-in-from-top-4">
                    <h2 className="text-xl font-bold mb-4">New Event Details</h2>
                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Event Title</label>
                                <input
                                    type="text" required
                                    value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
                                <div className="flex gap-2">
                                    <input
                                        type="date" required
                                        value={eventDate} onChange={(e) => setEventDate(e.target.value)}
                                        className="w-1/2 border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border"
                                    />
                                    <input
                                        type="text" required placeholder="HH:MM" pattern="(1[0-2]|0?[1-9]):([0-5][0-9])"
                                        title="Enter time in 12-hour format (e.g., 04:30 or 12:15)"
                                        value={eventTime} onChange={(e) => setEventTime(e.target.value)}
                                        className="w-1/4 border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border text-center"
                                    />
                                    <select
                                        value={eventAmPm} onChange={(e) => setEventAmPm(e.target.value)}
                                        className="w-1/4 border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border bg-white"
                                    >
                                        <option value="AM">AM</option>
                                        <option value="PM">PM</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Location <span className="text-red-500">*</span></label>
                                <input
                                    type="text" required
                                    value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                    className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border"
                                    placeholder="E.g. Main Auditorium"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Google Form Link (Optional)</label>
                                <input
                                    type="url"
                                    value={formData.google_form_link} onChange={(e) => setFormData({ ...formData, google_form_link: e.target.value })}
                                    className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border"
                                    placeholder="https://forms.gle/..."
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Target Department</label>
                                <select
                                    value={formData.target_department} onChange={(e) => setFormData({ ...formData, target_department: e.target.value })}
                                    className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border bg-white"
                                >
                                    <option value="All">All Departments</option>
                                    <option value="CSE">CSE</option>
                                    <option value="IT">IT</option>
                                    <option value="ECE">ECE</option>
                                    <option value="ME">ME</option>
                                    <option value="CE">CE</option>
                                    <option value="EEE">EEE</option>
                                    <option value="AIML">AIML</option>
                                    <option value="DS">DS</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Target Year</label>
                                <select
                                    value={formData.target_year} onChange={(e) => setFormData({ ...formData, target_year: e.target.value })}
                                    className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border bg-white"
                                >
                                    <option value="All">All Years</option>
                                    <option value="1">1st Year</option>
                                    <option value="2">2nd Year</option>
                                    <option value="3">3rd Year</option>
                                    <option value="4">4th Year</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="registration-deadline" className="block text-sm font-medium text-gray-700 mb-1">Registration Deadline (Optional)</label>
                            <input
                                id="registration-deadline"
                                type="datetime-local"
                                value={registrationDeadline} onChange={(e) => setRegistrationDeadline(e.target.value)}
                                className="w-full md:w-1/2 border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border"
                            />
                            <p className="text-xs text-gray-500 mt-1">If left blank, registration closes when the event starts.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <textarea
                                required rows="3"
                                value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-indigo-500 focus:border-indigo-500 py-2.5 px-3 border"
                            />
                        </div>
                        <div className="flex justify-end pt-2">
                            <button
                                type="submit" disabled={isSubmitting}
                                className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
                            >
                                {isSubmitting ? 'Creating...' : 'Publish Event'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {isLoading ? (
                    <div className="col-span-full p-8 text-center text-gray-500 animate-pulse bg-white rounded-2xl border border-gray-100 shadow-sm">Loading events...</div>
                ) : events.length === 0 ? (
                    <div className="col-span-full p-12 text-center flex flex-col items-center bg-white rounded-2xl border border-gray-100 shadow-sm">
                        <Calendar size={48} className="text-gray-300 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900">No events scheduled</h3>
                        <p className="text-gray-500 mt-1">Check back later for new updates.</p>
                    </div>
                ) : (
                    events.map((event) => (
                        <div key={event.id} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 flex flex-col hover:shadow-md transition-shadow group">
                            <div className="h-32 primary-gradient p-6 flex flex-col justify-end relative">
                                <div className="absolute top-4 right-4 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-white text-xs font-semibold">
                                    {new Date(event.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                </div>
                                <h3 className="text-xl font-bold text-white line-clamp-2">{event.title}</h3>
                            </div>

                            <div className="p-6 flex flex-col flex-1">
                                <div className="space-y-3 mb-6 flex-1">
                                    <div className="flex items-start gap-3 flex-wrap">
                                        <div className="flex items-center gap-1.5 text-sm text-gray-600 bg-gray-50 px-2.5 py-1 rounded-md border border-gray-100">
                                            <Clock size={14} className="text-indigo-500" />
                                            {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-sm text-gray-600 bg-gray-50 px-2.5 py-1 rounded-md border border-gray-100">
                                            <MapPin size={14} className="text-indigo-500" />
                                            <span className="truncate max-w-[120px]">{event.location}</span>
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed mt-2">
                                        {event.description}
                                    </p>
                                </div>

                                <div className="pt-4 border-t border-gray-100 flex items-center justify-between mt-auto">
                                    <div className="flex flex-col gap-1 text-xs text-gray-500">
                                        <div className="flex items-center gap-1.5"><Users size={14} /> Org: {event.created_by_name}</div>
                                        <div className="flex items-center gap-1.5">🎯 Target: {event.target_department !== 'All' ? event.target_department : 'All Branches'} ({event.target_year !== 'All' ? `Year ${event.target_year}` : 'Any Year'})</div>
                                        {event.registration_deadline && (
                                            <div className="flex items-center gap-1.5"><Clock size={14} /> Register by: {new Date(event.registration_deadline).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                                        )}
                                    </div>
                                    {event.registration_closed ? (
                                        <span className="text-sm font-semibold text-gray-500 bg-gray-100 px-4 py-2 rounded-lg cursor-not-allowed">
                                            Registration Closed
                                        </span>
                                    ) : user.role === 'Student' && (
                                        event.google_form_link ? (
                                            <a
                                                href={event.google_form_link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-sm font-semibold text-green-600 hover:text-green-800 bg-green-50 hover:bg-green-100 px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
                                            >
                                                Google Form Register
                                            </a>
                                        ) : (
                                            <button
                                                onClick={() => handleRegister(event.id)}
                                                className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-lg transition-colors"
                                            >
                                                Register NOW
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default Events;
