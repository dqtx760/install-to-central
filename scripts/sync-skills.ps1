# sync-skills.ps1 — 将中央仓库的新技能同步到所有智能体目录
# 用法：powershell -File sync-skills.ps1

$source = 'C:\Users\Administrator\.agents\skills'
$targets = @(
    'C:\Users\Administrator\.claude\skills',
    'C:\Users\Administrator\.codex\skills',
    'C:\Users\Administrator\.reasonix\skills',
    'C:\Users\Administrator\.workbuddy\skills',
    'C:\Users\Administrator\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\.user_skills'
)

Write-Host '=== Skill Sync Script ===' -ForegroundColor Cyan
Write-Host 'Source: $source' -ForegroundColor Cyan
Write-Host ''

$totalNew = 0
$totalExist = 0

$centralSkills = Get-ChildItem $source | Where-Object { $_.PSIsContainer } | ForEach-Object { $_.Name }

foreach ($target in $targets) {
    if (-not (Test-Path $target)) {
        Write-Host '[CREATE] $target' -ForegroundColor Yellow
        New-Item -ItemType Directory -Path $target -Force | Out-Null
    }

    $newCount = 0
    $existCount = 0
    $targetName = Split-Path $target -Parent | Split-Path -Leaf
    $shortTarget = '.\' + $targetName + '\skills'

    foreach ($skill in $centralSkills) {
        $linkPath = Join-Path $target $skill
        $sourcePath = Join-Path $source $skill

        if (-not (Test-Path -LiteralPath $linkPath)) {
            New-Item -ItemType Junction -Path $linkPath -Target $sourcePath | Out-Null
            Write-Host ('  [+] ' + $shortTarget + '/' + $skill) -ForegroundColor Green
            $newCount++
        } else {
            $existCount++
        }
    }

    # 自动清理中央仓库已卸载技能遗留的失效 Junction
    $removedCount = 0
    Get-ChildItem -LiteralPath $target -Force -ErrorAction SilentlyContinue | ForEach-Object {
        if ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) {
            $ expectedCentral = Join-Path $source $_.Name
            $linkTarget = $_.Target
            $pointsToCentral = ($linkTarget -and ($linkTarget -like "$source*"))
            if ($pointsToCentral -and -not (Test-Path -LiteralPath $expectedCentral)) {
                cmd /c rmdir "$($_.FullName)" | Out-Null
                Write-Host ('  [-] ' + $shortTarget + '/' + $_.Name + ' (uninstalled)') -ForegroundColor Yellow
                $removedCount++
            }
        }
    }

    Write-Host ('  ' + $shortTarget + ' -> new: ' + $newCount + ' / removed: ' + $removedCount + ' / existing: ' + $existCount) -ForegroundColor Gray
    $totalNew += $newCount
    $totalExist += $existCount
}

Write-Host ''
Write-Host ('Done! Added ' + $totalNew + ' links, synced ' + $totalExist + ' existing skills') -ForegroundColor Cyan

# 自动同步更新本地技能管理 HTML
$htmlUpdater = 'C:\Users\Administrator\.agents\update-skills-html.mjs'
if (Test-Path -LiteralPath $htmlUpdater) {
    Write-Host ''
    Write-Host '=== Updating skills-manager.html ===' -ForegroundColor Cyan
    node $htmlUpdater
}