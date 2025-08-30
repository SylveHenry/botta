# Botta Wall Implementation

The Botta Wall is a dynamic community showcase component that displays user profile pictures with animated motion. It's positioned below the countdown component on the homepage.

## Features

### 🎯 Core Functionality
- **Profile Collection**: Automatically collects user data when they sign in via OAuth or refresh their data on the `/airdrop` page
- **Dynamic Display**: Shows 50 random profile pictures at any given time
- **Animated Motion**: Profile pictures move continuously within the frame with realistic physics (bouncing off walls)
- **Profile Cycling**: If more than 50 profiles exist, one displayed picture is randomly replaced every second
- **Interactive**: Clicking any profile picture opens the user's Twitter profile in a new tab

### 📊 Data Management
- **MongoDB Integration**: Stores user profiles in MongoDB Atlas
- **Auto-Update**: Profiles are updated when users refresh their data
- **Efficient Storage**: Stores only essential data: Twitter ID, username, profile picture URL, and profile link

## Technical Implementation

### Database Schema
```typescript
interface UserProfile {
  _id?: string;
  twitterId: string;        // Unique Twitter user ID
  username: string;         // Twitter username
  profilePicture: string;   // High-quality profile image URL
  profileLink: string;      // Twitter profile URL
  createdAt: Date;         // First time saved
  updatedAt: Date;         // Last update time
}
```

### API Endpoints

#### `POST /api/user-profiles`
Saves or updates user profile data
```json
{
  "twitterId": "123456789",
  "username": "example_user",
  "profilePicture": "https://pbs.twimg.com/profile_images/...",
  "profileLink": "https://twitter.com/example_user"
}
```

#### `GET /api/user-profiles`
Retrieves user profiles with query parameters:
- `?type=random&count=50` - Get 50 random profiles
- `?type=all` - Get all profiles
- `?type=count` - Get total count only

### Component Architecture

#### BottaWall Component (`/components/BottaWall.tsx`)
- **Animation System**: Uses `requestAnimationFrame` for smooth 60fps motion
- **Physics Engine**: Simple collision detection with wall bouncing
- **Profile Management**: Handles cycling through profiles when count > 50
- **Responsive Design**: Adapts to different screen sizes

#### Key Features:
```typescript
// Animation constants
const WALL_WIDTH = 800;
const WALL_HEIGHT = 400;
const MAX_DISPLAYED = 50;
const MIN_SIZE = 40;
const MAX_SIZE = 60;
const SPEED = 0.5;
```

## Setup Instructions

### 1. MongoDB Atlas Setup
1. Create a MongoDB Atlas account at https://cloud.mongodb.com/
2. Create a new cluster
3. Create a database user with read/write permissions
4. Get your connection string
5. Add the connection string to your `.env.local` file:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/botta?retryWrites=true&w=majority
   ```

### 2. Environment Variables
Ensure your `.env.local` file includes:
```env
# MongoDB Configuration (for Botta Wall user profiles)
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/botta?retryWrites=true&w=majority

# Twitter OAuth (required for profile collection)
NEXT_PUBLIC_TWITTER_CLIENT_ID=your_twitter_client_id
TWITTER_CLIENT_SECRET=your_twitter_client_secret
NEXT_PUBLIC_REDIRECT_URI=http://localhost:3000/airdrop
```

### 3. Dependencies
The following dependencies are automatically installed:
- `mongodb` - MongoDB driver for Node.js
- `next` - Next.js framework
- `react` - React library

## Data Flow

### Profile Collection Triggers
1. **OAuth Sign-in**: When users authenticate via Twitter OAuth
2. **Data Refresh**: When users click the refresh button on `/airdrop` page

### Collection Process
1. User authenticates or refreshes data
2. Twitter API provides user data including profile image
3. Profile data is saved/updated in MongoDB
4. Botta Wall automatically fetches updated profiles

### Display Logic
1. Component loads and fetches all profiles from database
2. Randomly selects up to 50 profiles for display
3. Initializes each profile with random position and velocity
4. Starts animation loop for continuous motion
5. If profiles > 50, starts 1-second interval for cycling

## Customization Options

### Animation Settings
```typescript
// Modify these constants in BottaWall.tsx
const WALL_WIDTH = 800;      // Wall width in pixels
const WALL_HEIGHT = 400;     // Wall height in pixels
const MAX_DISPLAYED = 50;    // Maximum profiles shown
const MIN_SIZE = 40;         // Minimum profile size
const MAX_SIZE = 60;         // Maximum profile size
const SPEED = 0.5;           // Movement speed multiplier
```

### Styling
The component uses Tailwind CSS classes and can be customized by modifying:
- Background gradients
- Border styles
- Hover effects
- Loading animations

## Performance Considerations

### Optimization Features
- **Efficient Animation**: Uses `requestAnimationFrame` for optimal performance
- **Image Optimization**: Next.js Image component with proper sizing
- **Fallback Handling**: Graceful degradation when images fail to load
- **Memory Management**: Proper cleanup of intervals and animation frames

### Scalability
- **Database Indexing**: Automatic indexing on `twitterId` for fast lookups
- **Caching**: Profile data is cached in component state
- **Lazy Loading**: Images are loaded on-demand

## Troubleshooting

### Common Issues

1. **Profiles not appearing**
   - Check MongoDB connection string
   - Verify database permissions
   - Check browser console for API errors

2. **Images not loading**
   - Twitter profile images may have CORS restrictions
   - Fallback avatars are automatically generated

3. **Animation performance**
   - Reduce `MAX_DISPLAYED` count for better performance
   - Adjust `SPEED` constant for smoother motion

### Debug Mode
Enable debug logging by checking browser console for:
- `[DEBUG] Saved user profile for Botta Wall: username`
- `[DEBUG] Updated user profile for Botta Wall: username`

## Future Enhancements

### Potential Features
- **Profile Filtering**: Filter by verification status, follower count, etc.
- **Interaction Effects**: Hover animations, click effects
- **Social Stats**: Display follower counts, verification badges
- **Theme Customization**: Different visual themes
- **Mobile Optimization**: Touch-friendly interactions

### Performance Improvements
- **Virtual Scrolling**: For handling thousands of profiles
- **WebGL Rendering**: Hardware-accelerated animations
- **CDN Integration**: Cached profile images

## Security Considerations

- **Data Privacy**: Only public Twitter data is stored
- **Rate Limiting**: API endpoints include basic rate limiting
- **Input Validation**: All user inputs are validated
- **CORS Protection**: Proper CORS headers for API endpoints

The Botta Wall creates an engaging, dynamic showcase of your community members while maintaining optimal performance and user experience.