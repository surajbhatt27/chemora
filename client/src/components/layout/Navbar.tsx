import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Hexagon, Menu, X, Scale, FlaskConical, Grid3x3, Repeat, PieChart, Atom, Droplet, Beaker, TestTube, Wind } from "lucide-react";


export default function Navbar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const linkStyle = "px-2 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors";
    const mobileLinkStyle = "flex items-center gap-3 px-4 py-3 min-h-12 rounded-md text-base font-medium transition-colors";

    return (
        <nav className="border-b border-gray-800 bg-black sticky top-0 z-50">
            <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
                {/* Logo */}
                <NavLink
                    to="/"
                    className="flex items-center gap-2 text-xl font-semibold text-white tracking-tight hover:text-gray-200 transition-colors"
                    onClick={() => setIsMenuOpen(false)}
                >
                    <Hexagon className="w-5 h-5" />
                    <span>Chemora</span>
                </NavLink>

                {/* Desktop Navigation */}
                <div className="hidden lg:flex items-center gap-1">
                    <NavLink
                        to="/balance"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Balancer
                    </NavLink>

                    <NavLink
                        to="/stoichiometry"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Stoichiometry
                    </NavLink>

                    <NavLink
                        to="/acid-base"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Acid–Base
                    </NavLink>

                    <NavLink
                        to="/buffer"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Buffers
                    </NavLink>

                    <NavLink
                        to="/molar-mass"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Molar Mass
                    </NavLink>

                    <NavLink
                        to="/composition"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Composition
                    </NavLink>

                    <NavLink
                        to="/periodic-table"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Periodic Table
                    </NavLink>

                    <NavLink
                        to="/unit-converter"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Converter
                    </NavLink>

                    <NavLink
                        to="/solution"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Solution
                    </NavLink>

                    <NavLink
                        to="/gas-laws"
                        className={({ isActive }) =>
                            `${linkStyle} ${isActive
                                ? "bg-gray-800 text-white"
                                : "text-gray-400 hover:bg-gray-900 hover:text-white"
                            }`
                        }
                    >
                        Gas Laws
                    </NavLink>
                </div>

                {/* Mobile Menu Button */}
                <button
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="lg:hidden flex items-center justify-center min-w-11 min-h-11 p-2 rounded-md hover:bg-gray-900 transition-colors"
                    aria-label="Toggle menu"
                    aria-expanded={isMenuOpen}
                    aria-controls="mobile-menu"
                >
                    {isMenuOpen ? (
                        <X className="w-6 h-6 text-white" />
                    ) : (
                        <Menu className="w-6 h-6 text-white" />
                    )}
                </button>
            </div>

            {/* Mobile Dropdown Menu */}
            {isMenuOpen && (
                <div
                    id="mobile-menu"
                    className="lg:hidden border-t border-gray-800 bg-black py-2 px-4"
                >
                    <div className="flex flex-col gap-1">
                        <NavLink
                            to="/balance"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <Scale className="w-5 h-5" />
                            Balancer
                        </NavLink>

                        <NavLink
                            to="/stoichiometry"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <Atom className="w-5 h-5" />
                            Stoichiometry
                        </NavLink>

                        <NavLink
                            to="/acid-base"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <Droplet className="w-5 h-5" />
                            Acid–Base
                        </NavLink>

                        <NavLink
                            to="/buffer"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <Beaker className="w-5 h-5" />
                            Buffers
                        </NavLink>

                        <NavLink
                            to="/molar-mass"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <FlaskConical className="w-5 h-5" />
                            Molar Mass
                        </NavLink>

                        <NavLink
                            to="/composition"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <PieChart className="w-5 h-5" />
                            Composition
                        </NavLink>

                        <NavLink
                            to="/periodic-table"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <Grid3x3 className="w-5 h-5" />
                            Periodic Table
                        </NavLink>

                        <NavLink
                            to="/unit-converter"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <Repeat className="w-5 h-5" />
                            Converter
                        </NavLink>

                        <NavLink
                            to="/solution"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <TestTube className="w-5 h-5" />
                            Solution
                        </NavLink>

                        <NavLink
                            to="/gas-laws"
                            className={({ isActive }) =>
                                `${mobileLinkStyle} ${isActive
                                    ? "bg-gray-800 text-white"
                                    : "text-gray-400 hover:bg-gray-900 hover:text-white"
                                }`
                            }
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <Wind className="w-5 h-5" />
                            Gas Laws
                        </NavLink>
                    </div>
                </div>
            )}
        </nav>
    );
}