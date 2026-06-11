# # # # # # # # #  维持性指标  # # # # # # # # # # # # #
from io import BytesIO

import numpy as np
import pandas as pd
# import torch
from PIL import Image
from exceptiongroup import catch
from matplotlib import pyplot as plt
# from pytorch_msssim import ms_ssim
from scipy.stats import kurtosis, wasserstein_distance
from sklearn.cluster import MeanShift
from scipy.stats import ks_2samp

# 指标依赖函数
def detect_outliers(data):
    # 计算第1四分位数 Q1 和 第3四分位数 Q3
    Q1 = np.percentile(data, 25)
    Q3 = np.percentile(data, 75)

    # 计算IQR
    IQR = Q3 - Q1

    # 确定异常值的上下界限
    lower_bound = Q1 - 1.5 * IQR
    upper_bound = Q3 + 1.5 * IQR

    # 标记出异常值
    outliers = [i for i, x in enumerate(data) if x < lower_bound or x > upper_bound]
    return outliers
def find_two_largest(nums):
  if len(nums) < 2:
    return None, None  # 如果列表长度不足2，返回 None

  first, second = float('-inf'), float('-inf')
  firstIdx, secondIdx = 0, 0
  for idx, num in enumerate(nums):
    if num > first:
      second = first
      secondIdx = firstIdx
      first = num
      firstIdx = idx
    elif num > second:
      secondIdx = idx
      second = num
  return first, second, firstIdx, secondIdx
def find_two_minimum(nums):
  if len(nums) < 2:
    return None, None  # 如果列表长度不足2，返回 None

  first, second = float('inf'), float('inf')
  firstIdx, secondIdx = 0, 0
  for idx, num in enumerate(nums):
    if num < first:
      second = first
      secondIdx = firstIdx
      first = num
      firstIdx = idx
    elif num < second:
      second = num
      secondIdx = idx
  return first, second, firstIdx, secondIdx

def get_cluster_store(array, labels, cluster_centers):
  unique_label = np.unique(labels)
  ret = 0
  for i in range(len(array)):
    ci = cluster_centers[labels[i]][0]
    sum = 0
    xi = array[i][0]
    for k in unique_label:
      if xi - cluster_centers[k][0] != 0:
        sum += (xi - ci) / (xi - cluster_centers[k][0])
    if sum != 0:
      ret += 1 / sum
  return ret
def calculate_standardized_skewness(data):
    n = len(data)
    mean = np.mean(data)

    # 计算每个数据点与均值的三次差异和二次差异
    third_moment = np.sum((data - mean) ** 3) / n
    second_moment = np.sum((data - mean) ** 2) / n

    # 计算标准化偏度系数
    skewness_coefficient = third_moment / (second_moment ** 1.5)
    return skewness_coefficient

# 指标函数入口
def Max_element_C(data, noise_data):
    max_index1 = np.argmax(data)
    max_index2 = np.argmax(noise_data)

    # 判断最大值索引是否一致
    return 0 if max_index1 == max_index2 else 1
def Max_element_significance_S(data, noise_data=None):
    max1, max2, maxIdx1, maxIdx2 = find_two_largest(data)
    p1 = max1 / sum(data) + 1 - max2 / max1
    if max1 == 0 or max2 == 0:
        return 2

    if noise_data is None:
        return p1

    nmax1, nmax2, nmaxIdx1, nmaxIdx2 = find_two_largest(noise_data)
    p2 = nmax1 / sum(noise_data) + 1 - nmax2 / nmax1
    if nmax1 == 0 or nmax2 == 0:
        return 2

    # 显著性的值域是 [0, 2]
    if maxIdx1 != nmaxIdx1 or maxIdx2 != nmaxIdx2:
        return p1
    else:
        return abs(p1 - p2)
def Min_element_C(data, noise_data):
    # 获取两个列表的最大值的索引
    min_index1 = np.argmin(data)
    min_index2 = np.argmin(noise_data)

    # 判断最大值索引是否一致
    return 0 if min_index1 == min_index2 else 1
def Min_element_significance_S(data, noise_data=None):
    min1, min2, minIdx1, minIdx2 = find_two_minimum(data)
    if min1 == 0 or min1 == None:
        return 1
    p1 = max(data) / min1 + min2 / min1
    if noise_data is None:
        return p1
    nmin1, nmin2, nminIdx1, nminIdx2 = find_two_minimum(noise_data)
    if nmin1 == 0 or nmin1 == None:
        return 1
    p2 = max(noise_data) / nmin1 + nmin2 / nmin1
    if minIdx1 != nminIdx1 or minIdx2 != nminIdx2:
        return p1
    return abs(p1 - p2)
def Outliers_element_C(data, noise_data):
    # 获取两个列表中的异常值索引
    outliers_list1 = detect_outliers(data)
    outliers_list2 = detect_outliers(noise_data)

    # 比较两个列表的异常值索引是否一致
    if outliers_list1 == outliers_list2:
        return 0  # 一致
    else:
        return 1  # 不一致
def Outliers_element_significance_S(data, noise_data=None):
    # 将列表转换为 NumPy 数组以便进行数学运算
    array1 = np.array(data)
    mean1, std1 = np.mean(array1), np.std(array1)
    diff1 = np.max(np.abs(array1 - mean1)) / std1 if std1 != 0 else 0
    if noise_data is None:
        return diff1

    # 计算均值和标准差
    array2 = np.array(noise_data)
    mean2, std2 = np.mean(array2), np.std(array2)
    diff2 = np.max(np.abs(array2 - mean2)) / std2 if std2 != 0 else 0
    # 计算每个元素与均值的最大差异数值的绝对值



    outliers_list1 = detect_outliers(data)
    outliers_list2 = detect_outliers(noise_data)

    # 比较两个列表的异常值索引是否一致
    if outliers_list1 != outliers_list2:
        return diff1
    else:
        # 返回两个列表的差值绝对值
        return abs(diff1 - diff2)
def Skewness_value_C(data, noise_data, percent):
    skew1 = calculate_standardized_skewness(data)
    skew2 = calculate_standardized_skewness(noise_data)
    return 1 if abs(skew1 - skew2) < percent*skew1 else 0
def Skewness_value_S(data, noise_data=None):
    skew1 = calculate_standardized_skewness(data)
    if noise_data is None:
        return skew1
    skew2 = calculate_standardized_skewness(noise_data)
    return abs(skew1 - skew2)
def Discreteness_value_C(data, noise_data, percent):
    var1 = np.var(data)
    var2 = np.var(noise_data)
    return 1 if abs(var1 - var2) < percent*var1 else 0
def Discreteness_value_S(data, noise_data=None):
    var1 = np.var(data)
    if noise_data is None:
        return var1
    var2 = np.var(noise_data)
    return abs(var1 - var2)
def Heavy_Tailedness_value_C(data, noise_data, percent):
    var1 = kurtosis(data)
    var2 = kurtosis(noise_data)
    return 1 if abs(var1 - var2) < percent*var1 else 0
def Heavy_Tailedness_value_S(data, noise_data=None):
    var1 = kurtosis(data)
    if noise_data is None:
        return var1
    var2 = kurtosis(noise_data)
    return abs(var1 - var2)

def Rank_element_C(data, noise_data):
    # 获取排序后的索引
    sorted_index1 = np.argsort(data)
    sorted_index2 = np.argsort(noise_data)

    # 判断两个排序索引是否一致
    return 0 if np.array_equal(sorted_index1, sorted_index2) else 1
def Rank_element_S(data, noise_data):
    # 获取排序后的索引
    sorted_index1 = np.argsort(data)
    sorted_index2 = np.argsort(noise_data)

    # 判断两个排序索引是否一致
    return sum([abs(x1-x2) for x1, x2 in zip(sorted_index1, sorted_index2)])
def Max_value_C(data, noise_data, percent):
    max1 = np.max(data)
    max2 = np.max(noise_data)
    return 1 if abs(max1 - max2) < percent*max1 else 0
def Max_value_S(data, noise_data=None):
    max1 = np.max(data)
    if noise_data is None:
        return max1
    max2 = np.max(noise_data)
    return abs(max1 - max2)
def Min_value_C(data, noise_data, percent):
    min1 = np.min(data)
    min2 = np.min(noise_data)
    return 1 if abs(min1 - min2) < percent*min1 else 0
def Min_value_S(data, noise_data=None):
    min1 = np.min(data)
    if noise_data is None:
        return min1
    min2 = np.min(noise_data)
    return abs(min1 - min2)
def Outliers_value_C(data, noise_data, percent):
    # 获取两个列表中的异常值索引
    ret = 0
    outliers_list1 = detect_outliers(data)
    outliers_list2 = detect_outliers(noise_data)
    if len(outliers_list1) != len(outliers_list2):
        return 1
    for idx in range(len(outliers_list1)):
        if abs(outliers_list1[idx] - outliers_list2[idx]) < percent * outliers_list1[idx]:
            ret += 1
    if len(outliers_list1) == 0:
        return 1
    return ret / len(outliers_list1)
def Outliers_value_S(data, noise_data):
    # 获取两个列表中的异常值索引
    ret = 0
    outliers_list1 = detect_outliers(data)
    outliers_list2 = detect_outliers(noise_data)
    if len(outliers_list1) != len(outliers_list2):
        return 1
    for idx in range(len(outliers_list1)):
        ret += abs(outliers_list1[idx] - outliers_list2[idx]) / len(outliers_list1) / max(max(data), max(noise_data))
    return ret

def Clusters_element_C(data, noise_data):
    # 将列表转换为 NumPy 数组并调整形状，以适应聚类算法
    array1 = np.array(data).reshape(-1, 1)
    array2 = np.array(noise_data).reshape(-1, 1)

    # 使用 MeanShift 进行聚类
    try:
        ms1 = MeanShift()
        ms2 = MeanShift()

        ms1.fit(array1)
        ms2.fit(array2)

        # 获取聚类标签
        labels1 = ms1.labels_
        labels2 = ms2.labels_
        ret = 0
        for idx in range(len(labels1)):
            if labels1[idx] != labels2[idx]:
                ret += 1
        return ret/len(labels1)
    except Exception as e:
        return 0

def Clusters_element_significance_S(data, noise_data):
    # 将列表转换为 NumPy 数组并调整形状，以适应聚类算法
    array1 = np.array(data).reshape(-1, 1)
    array2 = np.array(noise_data).reshape(-1, 1)

    # 使用 MeanShift 进行聚类
    try:
        ms1 = MeanShift()
        ms2 = MeanShift()

        ms1.fit(array1)
        ms2.fit(array2)

        # 获取聚类标签
        labels1 = ms1.labels_
        labels2 = ms2.labels_

        cluster_centers1 = ms1.cluster_centers_
        cluster_centers2 = ms2.cluster_centers_

        cluster_score1 = get_cluster_store(array1, labels1, cluster_centers1)
        cluster_score2 = get_cluster_store(array2, labels2, cluster_centers2)
        return abs(cluster_score1 - cluster_score2)
    except Exception as e:
        return 10

def MSE_value_C(data, noise_data, percent):
    ret = 0
    for i in range(len(data)):
        if (data[i] - noise_data[i]) ** 2 < percent * data[i] ** 2:
            ret += 1
    return ret / len(data)
def MSE_value_S(data, noise_data):
    return sum([(i - j) ** 2 for i, j in zip(data, noise_data)])
def MAE_value_C(data, noise_data, percent):
    ret = 0
    for i in range(len(data)):
        if abs(data[i] - noise_data[i]) < percent * data[i]:
            ret += 1
    return ret / len(data)
def MAE_value_S(data, noise_data):
    return sum([abs(i - j) for i, j in zip(data, noise_data)])


metrics = ['Max_element_C', 'Max_element_significance_S', 'Min_element_C', 'Min_element_significance_S',
           'Outliers_element_C', 'Outliers_element_significance_S',
           'Skewness_value_C', 'Skewness_value_S',
           'Discreteness_value_C', 'Discreteness_value_S',
           'Heavy_Tailedness_value_C', 'Heavy_Tailedness_value_S',
           'Rank_element_C', 'Rank_element_S',
           'Max_value_C', 'Max_value_S', 'Min_value_C', 'Min_value_S', 'Outliers_value_C', 'Outliers_value_S',
           'Clusters_element_C', 'Clusters_element_significance_S',
           'MSE_value_C', 'MSE_value_S', 'MAE_value_C', 'MAE_value_S']

metrics_type = {
    # // utility_extra_epsilon 0.2
    # // O [percent]
    # // S [scope]
    # // T [percent, scope]
    # // V [scope]
    'Max_element_C': 'O',
    'Max_element_significance_S': 'S',
    'Min_element_C': 'O',
    'Min_element_significance_S': 'S',
    'Outliers_element_C': 'O',
    'Outliers_element_significance_S': 'S',
    'Skewness_value_C': 'T',
    'Skewness_value_S': 'V',
    'Discreteness_value_C': 'T',
    'Discreteness_value_S': 'V',
    'Heavy_Tailedness_value_C': 'T',
    'Heavy_Tailedness_value_S': 'V',
    'Rank_element_C': 'O',
    'Rank_element_S': 'V',
    'Max_value_C': 'T',
    'Max_value_S': 'V',
    'Min_value_C': 'T',
    'Min_value_S': 'V',
    'Outliers_value_C': 'T',
    'Outliers_value_S': 'V',
    'Clusters_element_C': 'O',
    'Clusters_element_significance_S': 'S',
    'MSE_value_C': 'T',
    'MSE_value_S': 'V',
    'MAE_value_C': 'T',
    'MAE_value_S': 'V',
}



# data = [10,11,20,30,40,50]
# epsilon = 1.0
# noise_data = runDAWA(data, 1)
# for metric in metrics:
#     value = globals()[metric](data, noise_data)
#     print(f'{metric}: {value}')