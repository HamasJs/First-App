#import <ReactCodegen/AppBlockerSpec/AppBlockerSpec.h>
#import <React-RCTAppDelegate/RCTDefaultReactNativeFactoryDelegate.h>
#import "FrictionBlocker-Swift.h"

@interface MindfulScreenTimeModule : NSObject <NativeScreenTimeSpec>
@end

@implementation MindfulScreenTimeModule {
  MindfulScreenTime *_screenTime;
}

+ (NSString *)moduleName { return @"ScreenTime"; }

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeScreenTimeSpecJSI>(params);
}

- (MindfulScreenTime *)screenTime
{
  if (_screenTime == nil) {
    _screenTime = [MindfulScreenTime new];
  }
  return _screenTime;
}

- (void)getAppearance:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  dispatch_async(dispatch_get_main_queue(), ^{
    resolve([[self screenTime] getAppearance]);
  });
}

- (void)setAppearance:(NSString *)mode resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  dispatch_async(dispatch_get_main_queue(), ^{
    [[self screenTime] setAppearance:mode];
    resolve(nil);
  });
}

- (void)perform:(NSString *)operation
        options:(NSArray<NSNumber *> *)options
        resolve:(RCTPromiseResolveBlock)resolve
         reject:(RCTPromiseRejectBlock)reject
{
  dispatch_async(dispatch_get_main_queue(), ^{
    [[self screenTime] perform:operation options:options completion:^(id value, NSError *error) {
      if (error != nil) {
        reject(@"SCREEN_TIME", error.localizedDescription, error);
      } else {
        resolve(value);
      }
    }];
  });
}

- (void)getState:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [self perform:@"getState" options:@[] resolve:resolve reject:reject];
}

- (void)authorize:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [self perform:@"authorize" options:@[] resolve:resolve reject:reject];
}

- (void)pickApps:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [self perform:@"pickApps" options:@[] resolve:resolve reject:reject];
}

- (void)setEnabled:(BOOL)enabled resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [self perform:@"setEnabled" options:@[@(enabled)] resolve:resolve reject:reject];
}

- (void)configure:(double)pauseSeconds
    snoozeMinutes:(double)snoozeMinutes
          resolve:(RCTPromiseResolveBlock)resolve
           reject:(RCTPromiseRejectBlock)reject
{
  [self perform:@"configure" options:@[@(pauseSeconds), @(snoozeMinutes)] resolve:resolve reject:reject];
}

- (void)beginPause:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [self perform:@"beginPause" options:@[] resolve:resolve reject:reject];
}

- (void)allowBreak:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [self perform:@"allowBreak" options:@[] resolve:resolve reject:reject];
}

- (void)endBreak:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [self perform:@"endBreak" options:@[] resolve:resolve reject:reject];
}

@end
