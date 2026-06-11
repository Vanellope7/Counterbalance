import numpy as np
from scipy.stats import kurtosis

from dpcomp_core import workload
from dpcomp_core.algorithm import dawa
from dpcomp_core.algorithm import privelet
from dpcomp_core.algorithm import mwemND
from dpcomp_core.algorithm import HB
from dpcomp_core.algorithm import DPcube1D, identity
from dpcomp_core.algorithm import ahp
from dpcomp_core.algorithm import thirdparty


def runDAWA(data, epsilon):
  bin = len(data)
  domain = (bin, ) # 扫描的domain 0~bin-1
  epsilon = epsilon


  seed = np.random.randint(10000)
  shape_list = [(2, )] # 查询的宽度
  size = 500

  w = workload.SpecialRange(domain_shape_int=bin, data=data)
  # w = workload.RandomRange(shape_list=shape_list,
  #                        domain_shape=domain,
  #                        size=size,
  #                        seed=seed)
  a = dawa.dawa_engine()
  data = np.array(data)
  x_hat = a.Run(w, data, epsilon, seed)
  return x_hat

def runPrivelet(data, epsilon):
  bin = len(data)
  domain = (bin, ) # 扫描的domain 0~bin-1
  epsilon = epsilon


  seed = np.random.randint(10000)
  shape_list = [(1, )] # 查询的宽度
  size = 500

  w = workload.SpecialRange(domain_shape_int=bin, data=data)
  a = privelet.privelet_engine()
  data = np.array(data)
  x_hat = a.Run(w, data, epsilon, seed)
  return x_hat

def runMWEM(data, epsilon):
  bin = len(data)
  domain = (bin, ) # 扫描的domain 0~bin-1
  epsilon = epsilon


  seed = np.random.randint(10000)

  w = workload.SpecialRange(domain_shape_int=bin, data=data)
  a = mwemND.mwemND_simple_engine()
  data = np.array(data)
  x_hat = a.Run(w, data, epsilon, seed)
  return x_hat

def runHB(data, epsilon):
  bin = len(data)
  domain = (bin, ) # 扫描的domain 0~bin-1
  epsilon = epsilon


  seed = np.random.randint(10000)
  shape_list = [(1, )] # 查询的宽度
  size = 500

  w = workload.SpecialRange(domain_shape_int=bin, data=data)
  a = HB.HB_engine()
  data = np.array(data)
  x_hat = a.Run(w, data, epsilon, seed)
  return x_hat

def runDPcube(data, epsilon):
  bin = len(data)
  domain = (bin, ) # 扫描的domain 0~bin-1
  epsilon = epsilon


  seed = np.random.randint(10000)
  shape_list = [(1, )] # 查询的宽度
  size = 500

  w = workload.SpecialRange(domain_shape_int=bin, data=data)
  a = DPcube1D.DPcube1D_engine()
  data = np.array(data)
  x_hat = a.Run(w, data, epsilon, seed)
  return x_hat

def runidentity(data, epsilon):
  bin = len(data)
  domain = (bin, ) # 扫描的domain 0~bin-1
  epsilon = epsilon


  seed = np.random.randint(10000)
  shape_list = [(1, )] # 查询的宽度
  size = 500

  w = workload.SpecialRange(domain_shape_int=bin, data=data)
  a = identity.identity_engine()
  data = np.array(data)
  x_hat = a.Run(w, data, epsilon, seed)
  return x_hat

def runAHP(data, epsilon):
  bin = len(data)
  domain = (bin, ) # 扫描的domain 0~bin-1

  seed = np.random.randint(10000)
  shape_list = [(1, )] # 查询的宽度
  size = 5000
  w = workload.SpecialRange(domain_shape_int=bin, data=data)

  a = ahp.ahp_engine()
  data = np.array(data)
  x_hat = a.Run(w, data, epsilon, seed)
  return x_hat

def runLaplace(data, epsilon):
  # 生成拉普拉斯噪声
  size = len(data)
  if type(data) != list:
    data = data.astype(np.float64)
  data += np.random.laplace(0, 1/epsilon, size)
  return data

def runPHP(data, epsilon):
  bin = len(data)
  seed = np.random.randint(10000)
  w = workload.SpecialRange(domain_shape_int=bin, data=data)
  a = thirdparty.php_engine()
  data = np.array(data)
  test_list = []
  x_hat = a.Run(w, data, epsilon, seed, test_list)
  return x_hat

def runEFPA(data, epsilon):
  bin = len(data)
  seed = np.random.randint(10000)
  w = workload.SpecialRange(domain_shape_int=bin, data=data)
  a = thirdparty.efpa_engine()
  data = np.array(data)
  x_hat = a.Run(w, data, epsilon, seed)
  return x_hat

# def runStructureFirst(data, epsilon):
#   bin = len(data)
#   seed = np.random.randint(10000)
#   w = workload.SpecialRange(domain_shape_int=bin, data=data)
#   a = thirdparty.StructureFirst_engine()
#   data = np.array(data)
#   x_hat = a.Run(w, data, epsilon, seed)
#   return x_hat

def find_two_largest(nums):
  if len(nums) < 2:
    return None, None  # 如果列表长度不足2，返回 None

  first, second = float('-inf'), float('-inf')
  for num in nums:
    if num > first:
      second = first
      first = num
    elif num > second:
      second = num
  return first, second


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

# 计算标准化偏度系数
def calculate_standardized_skewness(data):
    n = len(data)
    mean = np.mean(data)

    # 计算每个数据点与均值的三次差异和二次差异
    third_moment = np.sum((data - mean) ** 3) / n
    second_moment = np.sum((data - mean) ** 2) / n

    # 计算标准化偏度系数
    skewness_coefficient = third_moment / (second_moment ** 1.5)
    return skewness_coefficient


# IQR异常值检测算法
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

def calculate_heavy_tailedness(data):
  # 计算样本的峰度（Excess Kurtosis）
  kurt = kurtosis(data)

  if kurt > 0:
    tail_type = "Heavy-tailed (Positive Kurtosis)"
  elif kurt < 0:
    tail_type = "Light-tailed (Negative Kurtosis)"
  else:
    tail_type = "Normal (Zero Kurtosis)"

  return kurt, tail_type


def MSE(data, noise_data):
  return sum([(i - j) ** 2 for i, j in zip(data, noise_data)]) / len(data)

def MAE(data, noise_data):
  return sum([abs(i - j) for i, j in zip(data, noise_data)]) / len(data)

def Max_C(data, noise_data):
  max_index1 = np.argmax(data)
  max_index2 = np.argmax(noise_data)

  # 判断最大值索引是否一致
  return 0 if max_index1 == max_index2 else 1

def Max_S(data, noise_data):
  max1, max2 = find_two_largest(data)
  p1 = max1 / sum(data) + 1 - max2 / max1
  nmax1, nmax2 = find_two_largest(noise_data)
  p2 = nmax1 / sum(noise_data) + 1 - nmax2 / nmax1
  return abs(p1 - p2)

def Min_C(data, noise_data):
  # 获取两个列表的最大值的索引
  min_index1 = np.argmin(data)
  min_index2 = np.argmin(noise_data)

  # 判断最大值索引是否一致
  return 0 if min_index1 == min_index2 else 1

def Rank_S(data, noise_data):
  # 获取排序后的索引
  sorted_index1 = np.argsort(data)
  sorted_index2 = np.argsort(noise_data)

  # 判断两个排序索引是否一致
  return 0 if np.array_equal(sorted_index1, sorted_index2) else 1

# time = 1000
# algorithm = ['DAWA']
# sum_mse = 0
# sum_abs = 0
# bl_mse = 0
# bl_abs = 0
# histogram = [10, 20, 15, 18, 30, 22, 17, 12]
# n = len(histogram)
# epsilon = 1.0
# for i in range(time):
#   noisy_histogram = runAHP(histogram, epsilon)
#   sum_mse += get_mse(histogram, noisy_histogram)
#   sum_abs += get_abs(histogram, noisy_histogram)
#   bl_mse += np.sum(laplace_noise(1 / epsilon, n) ** 2)
#   bl_abs += np.sum(abs(laplace_noise(1 / epsilon, n)))
#
#
# sum_mse /= time
# sum_abs /= time
# bl_mse /= time
# bl_abs /= time
# print("runAHP: ", sum_mse, sum_abs)
# print("runLap: ", bl_mse, bl_abs)


